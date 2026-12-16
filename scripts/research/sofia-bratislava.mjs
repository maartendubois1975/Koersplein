import {sessionCalendar} from '../history/trading-calendar.mjs';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chart} from './southeast.mjs';
import {vehicle} from './central-screen.mjs';
import {validIsin, issuerKey} from './nordic-main.mjs';
import {parseBseIdentity} from '../history/providers/bse-sofia.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const load = path => JSON.parse(readFileSync(path));
const hash = data => createHash('sha256').update(data).digest('hex');
const sofia = load('data/euronext-sofia.json').shares;
const bratislava = load('data/euronext-bratislava.json').shares;

export function segment(profile, share) {
  const identity = parseBseIdentity(profile, share.symbol, share.isin);
  const fields = profile['1'].result.data;
  const keys = fields.map(([k])=>k.trim());
  if (new Set(keys).size !== keys.length) throw Error('Conflicting profile');
  const info = Object.fromEntries(fields);
  if (!validIsin(share.isin) || share.mic !== 'XBUL' || share.currency !== 'EUR' ||
      identity.currency !== 'EUR' || info['Security Type'] !== 'shares') return null;
  const label = info['Market segment'];
  if (identity.market === 'BaSE Alternative Market' && label === 'Equities Segment') return 'ABUL';
  if (!identity.market && label === 'beam Equities') return 'GBUL';
  return null;
}

export function sessions(payload, first) {
  const [d,m,y] = first.split('.');
  const start = [y,m,d].join('-');
  if (!/^\d{4}-\d\d-\d\d$/.test(start) || new Date(start).toISOString().slice(0,10)!==start)
    throw Error('Invalid first trade');
  const dates = chart(payload);
  for (const date of Object.keys(dates)) {
    if (date < start || !sessionCalendar('XBUL',date).open) dates[date]='CALENDAR_REVIEW';
  }
  return dates;
}

const normalize = name => issuerKey(name.normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/,?\s*a\.s\.$/i,'').replace('Mount.', 'mountain'));
export function monthly(text, period) {
  const month = new Date(period+'-01T00:00:00Z').toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'});
  if (!text.toLowerCase().includes('monthly trading summary - '+month.toLowerCase()))
    throw Error('Wrong report month');
  const section = text.match(/^Shares and Units\s*$([\s\S]*?)^AKCIE a PL SPOLU/im)?.[1];
  if (!section || !/ISIN/i.test(section) || !/Last Price/i.test(section)) throw Error('Unknown share table '+period);
  const rows = [], seen = new Set();
  for (const line of section.split('\n')) {
    const row = line.trim().replace(/\s+/g,' ').match(/^[HPV] (.+?) ((?:SK|CS)\d{10}) (.*)$/);
    if (!row) continue;
    const [,name,isin,values] = row;
    const match = values.match(/ (\d+,\d+) (\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    const date = match && [match[4],match[3].padStart(2,'0'),match[2].padStart(2,'0')].join('-');
    const shares = bratislava.filter(s=>s.isin===isin && s.mic==='XBRA' && s.currency==='EUR');
    let status = 'LAST_PRICE_ONLY';
    if (!validIsin(isin) || shares.length!==1 || vehicle(name) || normalize(name)!==normalize(shares[0].name))
      status='ISSUER_REVIEW';
    else if (!date || !date.startsWith(period+'-') || !(Number(match[1].replace(',','.'))>0) ||
             !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date ||
             !sessionCalendar('XBRA',date).open) status='DATE_OR_PRICE_REVIEW';
    if (seen.has(isin)) throw Error('Duplicate monthly identity');
    seen.add(isin);
    rows.push({isin,status,...(status==='LAST_PRICE_ONLY'?{date}:{})});
  }
  if (!rows.length) throw Error('No share observations');
  return rows;
}

async function build(dir, sk) {
  const previous = load('research/admission/2026-12-14/southeast.json');
  const sources = [], markets = {ABUL:[],GBUL:[],XBRA:[]}, repairs=[];
  const existing = new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  const all = load('data/europe-admission-plan.json').markets.flatMap(m=>load(m.inventoryFile).shares);
  const ids = Object.groupBy(all,s=>s.isin);
  const root = 'https://www.bse-sofia.bg/en/';
  for (const share of sofia) {
    const {isin,symbol,name} = share;
    const file = 'id-'+symbol;
    const source = previous.sources.find(s=>s.file===file);
    if (!source) continue;
    const raw = readFileSync(join(dir,file));
    if (hash(raw)!==source.sha256) throw Error('Profile changed '+symbol);
    const profile = JSON.parse(raw);
    let mic;
    try { mic=segment(profile,share); }
    catch { repairs.push({isin,reason:'PROFILE_REVIEW'}); continue; }
    if (!mic) continue;
    if (existing.has(isin) || ids[isin]?.length!==1 || vehicle(name) || /AD[SС]I[CТ]|REIT|investment|fund/i.test(name)) {
      repairs.push({isin,mic,reason:'ISSUER_REVIEW'});
      continue;
    }
    const bars = 'bars-'+symbol;
    if (!existsSync(join(dir,bars))) { repairs.push({isin,mic,reason:'MISSING_CHART'}); continue; }
    const data = readFileSync(join(dir,bars));
    const url = root+'get/charts/history?symbol='+symbol+'&resolution=1D&from=1767225600&to=1797033600&countback=10000';
    sources.push(source,{file:bars,url,sha256:hash(data)});
    const first = parseBseIdentity(profile,symbol,isin).firstTradingDate;
    const dates = sessions(JSON.parse(data),first);
    const checked = Object.keys(dates).filter(d=>dates[d]==='CHECKED').sort();
    for (const [date,reason] of Object.entries(dates)) if (reason!=='CHECKED') repairs.push({isin,date,reason});
    if (!checked.length) repairs.push({isin,reason:'NO_VERIFIED_BARS'});
    markets[mic].push({isin,symbol,first,checked});
  }
  const index = readFileSync(join(sk,'month'));
  sources.push({file:'month',url:'https://www.bsse.sk/bcpb/trhove-data/statistika/mesacna/',sha256:hash(index)});
  const urls = new Set(index.toString().match(/https:\/\/www\.bsse\.sk\/bcpb\/wp-content\/uploads\/2026\/\d\d\/Mesacna-statistika-[^"]*2026[^"]*\.pdf/g));
  for (const url of urls) {
    const file = url.split('/').pop(), path = join(sk,file);
    const period = '2026-'+String(Number(url.split('/').at(-2))-1).padStart(2,'0');
    if (!existsSync(path)) { repairs.push({url,reason:'MISSING_REPORT'}); continue; }
    sources.push({file,url,sha256:hash(readFileSync(path))});
    const rows = monthly(execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'}),period);
    for (const row of rows) {
      if (row.status==='LAST_PRICE_ONLY' && !existing.has(row.isin) && ids[row.isin]?.length===1) markets.XBRA.push(row);
      else repairs.push({...row,period,reason:row.status==='LAST_PRICE_ONLY'?'DUPLICATE_REVIEW':row.status});
    }
  }
  return {mode:'RESEARCH_ONLY',admitted:0,archived:0,confirmedNoTrade:0,markets,sources,repairs,
    scope:'ABUL and GBUL are XBUL segments. Chart dates in 2026 through Dec 11, EUR. Missing days unknown. XBRA monthly last price dates only, no daily volume.',
    next:'XBRA PriceList/GetShare HTTP 400. Verify primary listing, operations, calendar, official close, retention, commercial and transfer rights before admission.'};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
