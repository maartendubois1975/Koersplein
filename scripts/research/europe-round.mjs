import {readFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {regionalList} from './southeast.mjs';
import {vehicle} from './central-screen.mjs';
import {validIsin,issuerKey} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {MSE_PRICE_LIST_URL,parseMseOfficialPriceList} from '../history/providers/mse-official-price-list.mjs';

const load=async file=>JSON.parse(await readFile(file));
const proof=name=>load('research/admission/2026-12-14/'+name+'.json');
const sha=raw=>createHash('sha256').update(raw).digest('hex');

export function primary(text,day) {
  const header=new Date(day+'T12:00:00Z').toLocaleDateString('en-US',
    {weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const equity=text.split(/^\s*Corporate Bonds\s*$/m);
  if (equity.length<2 || !equity[0].includes(header) || !equity[0].includes('Official List')) throw Error('LIST_CONTEXT');
  const map=new Map();
  for (const line of equity[0].split('\n')) {
    const match=line.trim().match(/^([A-Z0-9]{12})\s+.*\bOrd\b.*\s+(\S+)\s+EUR\s+Primary$/);
    if (!match) continue;
    if (!validIsin(match[1])||map.has(match[1])) throw Error('LIST_IDENTITY');
    map.set(match[1],match[2]);
  }
  if (!map.size) throw Error('NO_PRIMARY_ROWS');
  return map;
}

export function luxMatches(s,rows) {
  const matches=rows.filter(r=>r.isin===s.isin);
  if (matches.length!==1) return false;
  const [r]=matches;
  return r.instrumentType==='ACT' && r.instrumentSubtype==='ACT' && r.status==='ADMI' &&
    r.currency===s.currency && r.marketData?.micCode==='XLUX' && r.marketData.mnemoCode===s.symbol &&
    r.marketSegment===s.segment && r.marketData.segmentCode===s.segment;
}

export async function build(dir) {
  const sources=[],repairs=[],markets={},sessions=new Map();
  async function capture(file,url) {
    const path=join(dir,file),raw=await readFile(path);
    sources.push({file,url,sha256:sha(raw),observedAt:(await stat(path)).mtime.toISOString()});
    return raw;
  }
  for (const d of (await readdir(dir)).filter(x=>/^2026-\d\d-\d\d$/.test(x)).sort()) {
    const raw=await capture(d,'https://rest.ljse.si/web/Bvt9fe2peQ7pwpyYqODM/price-list/XLJU/'+d+'/csv?language=EN');
    if (d>=sources.at(-1).observedAt.slice(0,10)) throw Error('UNFINISHED_DAY');
    sessions.set(d,regionalList(raw.toString(),d,'XLJU'));
  }
  if (!sessions.size) throw Error('NO_SESSIONS');
  const pdf=async (file,url)=>execFileSync('pdftotext',['-layout','-','-'],{input:await capture(file,url)}).toString();
  const price=parseMseOfficialPriceList(await pdf('prices',MSE_PRICE_LIST_URL));
  const list=primary(await pdf('XMAL','https://cdn.borzamalta.com.mt/download/Official_list/official_list.pdf'),price.snapshotDate);
  const lux=JSON.parse(await capture('lux','https://graphqlaz.luxse.com/v1/graphql')).data.searchEquitiesWithBBO;
  sources.at(-1).post=await load(join(dir,'query'));
  if (lux.totalHits!==lux.securities.length || !lux.totalHits) throw Error('PARTIAL_LUX');
  const plan=await load('data/europe-admission-plan.json');
  const approved=await approvedCompanyUniverse();
  const all=approved.flatMap(m=>m.shares);
  const inventories={};
  for (const m of plan.markets) {
    const catalog=await load(m.inventoryFile);
    inventories[m.mic]=catalog;
    all.push(...catalog.shares);
  }
  const ids=Object.groupBy(all,s=>s.isin),names=Object.groupBy(all,s=>issuerKey(s.company||s.name||''));
  for (const mic of ['XLJU','XMAL','XLUX','XBRA','XCYS']) {
    const catalog=inventories[mic];
    const blocked=['XBRA','XCYS'].includes(mic);
    if (blocked) await capture(mic,catalog.sourceUrl);
    const m=markets[mic]={status:blocked?'BLOCKED':'PARTIAL',review:[],matches:0,history:{},counts:{}};
    for (const s of catalog.shares) {
      const {isin,symbol}=s,flags=[];
      if (!validIsin(isin)||s.mic!==mic||s.currency!=='EUR'||ids[isin].length!==1) flags.push('IDENTITY');
      const name=s.company||s.name||'';
      if (!name||vehicle(name)||names[issuerKey(name)].length!==1) flags.push('ISSUER');
      if (blocked) flags.push('DYNAMIC_REGISTER_REQUIRED');
      if (mic==='XLUX') {
        if (luxMatches(s,lux.securities)) m.matches++;
        else flags.push('LOCAL_LISTING');
      }
      if (mic==='XMAL') {
        const row=price.rows.get(isin);
        if (list.get(isin)===symbol && row?.symbol===symbol && row.lastTradeDate &&
            row.lastTradeDate<=price.snapshotDate && row.lastClose>0) {
          m.matches++;
          (m.lastTradeOnly??={})[isin]=row.lastTradeDate;
        } else flags.push('PRIMARY_OR_LAST_TRADE');
      }
      if (mic==='XLJU') {
        const checked=[],issues={};
        for (const [date,rows] of sessions) {
          const row=rows.get(isin);
          const status=!row?'MISSING':row.symbol!==symbol||row.currency!==s.currency?'IDENTITY':row.status;
          m.counts[status]=(m.counts[status]||0)+1;
          if (status==='CHECKED') checked.push(date);
          else (issues[status]??=[]).push(date);
        }
        if (checked.length) {
          m.matches++;
          m.history[isin]=[checked.length,checked[0],checked.at(-1)];
        } else flags.push('NO_CHECKED_DAY');
        if (Object.keys(issues).length) repairs.push([mic,isin,issues]);
      }
      if (flags.length) repairs.push([mic,isin,flags]);
      else m.review.push(isin);
    }
  }
  const worklist=approved.map(m=>({mic:m.mic,status:'OPERATIONAL',companies:m.shares.length}));
  const central=await proof('central-screen'), southeast=await proof('southeast');
  for (const m of plan.markets) {
    const mic=m.mic;
    const item=markets[mic]||central[mic]||southeast.markets[mic];
    const evidence=markets[mic]?'europe-round':central[mic]?'central-screen':southeast.markets[mic]?'southeast':
      ['XSTO','XCSE','XHEL','XICE'].includes(mic)?'nordic-main':
      ['XTAL','XRIS','XLIT'].includes(mic)?'baltic-session':'europe-reference';
    worklist.push({mic,status:item?.status||'PARTIAL',evidence,inventory:m.inventoryFile});
  }
  return {worklist,markets,sources,repairs,observedDates:[...sessions.keys()],snapshot:price.snapshotDate,
    admitted:0,publication:false,archiveAllowed:false,
    next:'Obtain local issuer, primary listing, calendar and price evidence. Confirm storage, commercial and transfer rights.'};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
