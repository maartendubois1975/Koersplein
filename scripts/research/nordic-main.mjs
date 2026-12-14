import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const markets={XSTO:['STO','Stockholm','SEK'],XCSE:['CPH','Copenhagen','DKK'],
  XHEL:['HEL','Helsinki','EUR'],XICE:['ICE','Iceland','ISK']};
const segments=['LARGE_CAP','MID_CAP','SMALL_CAP'];
const base='https://api.nasdaq.com/api/nordic/screener/shares?category=MAIN_MARKET&tableonly=false';
const hash=x=>createHash('sha256').update(x).digest('hex');
const clean=x=>x.replace(/<[^>]*>|&nbsp;/g,' ').replace(/\s+/g,' ').trim();

export function calendars(html) {
  const result={};
  for (const year of [2026,2027]) {
    const table=html.split('Exchange Holiday Schedule '+year).at(-1).split('</table>')[0];
    const rows=[...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>
      [...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>clean(c[1])));
    if (rows[0]?.[1]!=='Equity/Equity derivatives') throw Error('EQUITY_COLUMN');
    for (const [mic,[,city]] of Object.entries(markets)) {
      const match=rows.filter(r=>r[0]===city);
      if (match.length!==1 || !match[0][1].startsWith('Closed ')) throw Error('HOLIDAY_ROW');
      const [closed,half]=match[0][1].slice(7).split(/ Half trading days?: /);
      const dates=s=>s?s.split(/;\s*/).map(t=>{
        if (!/^[A-Za-z]+ \d{1,2}, \d{4}$/.test(t) || !t.endsWith(', '+year)) throw Error('DATE');
        return new Date(t+' UTC').toISOString().slice(0,10);
      }):[];
      const days={closed:dates(closed),halfDays:dates(half)};
      const all=[...days.closed,...days.halfDays];
      if (!days.closed.length || new Set(all).size!==all.length) throw Error('HOLIDAY_CONFLICT');
      (result[mic]??={})[year]=days;
    }
  }
  return result;
}

export function session(calendar,mic,date) {
  const day=new Date(date+'T00:00:00Z'), year=calendar[mic]?.[date.slice(0,4)];
  if (!year || day.toISOString().slice(0,10)!==date) throw Error('UNSUPPORTED_SESSION');
  if ([0,6].includes(day.getUTCDay()) || year.closed.includes(date)) return 'CLOSED';
  return year.halfDays.includes(date)?'HALF':'FULL';
}

export function validIsin(id) {
  if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(id)) return false;
  const digits=id.replace(/[A-Z]/g,c=>parseInt(c,36)).split('').reverse();
  return digits.reduce((sum,c,i)=>sum+(i%2?2*c-(c>4?9:0):Number(c)),0)%10===0;
}

export function parsePage(page,mic,segment) {
  const rows=page.data?.instrumentListing?.rows, p=page.data?.pagination;
  if (!markets[mic] || !segments.includes(segment) || page.status?.rCode!==200 ||
      !rows?.length || p?.total!==rows.length || p.page!==1 || p.totalPages!==1) throw Error('INCOMPLETE_PAGE');
  return rows.map(({isin,symbol,currency,assetClass,fullName,sector,micCode})=>{
    if (assetClass!=='SHARES' || !fullName || !symbol || (micCode && micCode!==mic)) throw Error('WRONG_INSTRUMENT');
    return {mic,segment,isin,symbol,currency,fullName,sector};
  });
}

export function issuerKey(name) {
  return name.normalize('NFKC').trim().toUpperCase().replace(/\s+(?:CLASS )?[ABCD]$/, '').replace(/\s+/g,' ');
}

export function blockers(row,duplicate,existing) {
  const flags=[];
  if (!validIsin(row.isin)) flags.push('INVALID_ISIN');
  if (row.currency!==markets[row.mic][2]) flags.push('CURRENCY_REVIEW');
  if (duplicate || existing) flags.push('MULTIPLE_LISTINGS');
  if (/\b(ETF|ETN|SPAC|UCITS|fund|warrant|certificate|acquisition corp|investment|holdings?)\b/i.test(row.fullName))
    flags.push('VEHICLE_REVIEW');
  if (row.sector==='Financials' || !row.sector) flags.push('ACTIVITY_REVIEW');
  return flags;
}

export async function build(dir) {
  const sources=[],rows=[],previous={},worklist=[],repairs=[];
  async function capture(file,url) {
    const path=join(dir,file), raw=await readFile(path);
    sources.push({file,url,sha256:hash(raw),observedAt:(await stat(path)).mtime.toISOString()});
    return raw.toString();
  }
  const calendar=calendars(await capture('f1','https://www.nasdaq.com/european-market-activity/trading-hours'));
  const plan=JSON.parse(await readFile('data/europe-admission-plan.json'));
  const reference=JSON.parse(await readFile('research/admission/2026-12-14/europe-reference.json'));
  const active=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  for (const [mic,[code]] of Object.entries(markets)) {
    previous[mic]=JSON.parse(await readFile(plan.markets.find(m=>m.mic===mic).inventoryFile)).shares;
    for (const segment of segments) {
      const file=code+'_'+segment;
      const page=JSON.parse(await capture(file,base+'&market='+code+'&segment='+segment));
      rows.push(...parsePage(page,mic,segment));
    }
  }
  const grouped=Object.groupBy(rows,r=>r.isin);
  const names=Object.groupBy(rows,r=>issuerKey(r.fullName));
  for (const mic of Object.keys(markets)) {
    const local=rows.filter(r=>r.mic===mic), old=previous[mic];
    const exact=new Set(reference.worklist.find(m=>m.mic===mic).exact);
    const leads=[];
    for (const r of local) {
      const flags=blockers(r,grouped[r.isin].length>1,active.has(r.isin));
      if (names[issuerKey(r.fullName)].length>1) flags.push('POSSIBLE_SHARE_CLASSES');
      const matched=old.filter(s=>s.isin===r.isin && s.symbol===r.symbol && s.currency===r.currency);
      if (matched.length!==1) flags.push(mic==='XICE' && old.some(s=>s.symbol===r.symbol && s.isin==='XICE:'+r.symbol)
        ?'PLACEHOLDER_SYMBOL_ONLY':'INVENTORY_MISMATCH');
      if (flags.length) repairs.push([mic,r.segment,r.isin,r.symbol,flags]);
      else leads.push([r.isin,r.symbol,exact.has(r.isin)]);
    }
    const absent=old.filter(s=>!local.some(r=>r.isin===s.isin || (s.isin==='XICE:'+s.symbol && r.symbol===s.symbol)));
    for (const s of absent) repairs.push([mic,null,s.isin,s.symbol,['NOT_IN_SNAPSHOT']]);
    worklist.push({mic,status:'PARTIAL',listed:local.length,absent:absent.length,leads,
      next:'Verify issuer activity, unique issuer, primary venue and source rights before admission'});
  }
  return {sources,calendar,worklist,repairs,leadFields:['isin','symbol','T7 primary MIC indication'],
    repairFields:['mic','segment','isin','symbol','flags'],publication:false,archiveAllowed:false,
    rights:'Commercial use and transfer unresolved',admitted:0};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
