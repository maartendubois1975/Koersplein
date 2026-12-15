import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {europeAdmissionPlan,candidateCollectionMarkets} from './europe-admission.mjs';
import {sessionCalendar,latestClosedSession} from './trading-calendar.mjs';
import {parseBalticStatistics} from './official-daily-status.mjs';
import {listings,session} from './providers/baltic-session.mjs';

const hash=raw=>createHash('sha256').update(raw).digest('hex');
export function check(row,inventory,page,date) {
  const match=inventory.filter(s=>s.isin===row.isin);
  if(match.length!==1||match[0].mic!==row.mic||match[0].symbol!==row.symbol||
      match[0].currency!=='EUR') return 'IDENTITY_REVIEW';
  if(!page) return 'MISSING_INSTRUMENT_PAGE';
  return session(page,row,date);
}

export function fallback(row,stat,date) {
  if(!stat||stat.mic!==row.mic||stat.isin!==row.isin||stat.date!==date||stat.snapshotDate!==date)
    return 'STATS_IDENTITY_OR_DATE';
  if(stat.trades!==row.trades||stat.volume!==row.volume||!Number.isSafeInteger(row.volume)||
     !Number.isSafeInteger(row.trades)) return 'STATS_ACTIVITY_CONFLICT';
  if(stat.status==='NO_TRADES'&&row.trades===0&&row.volume===0&&stat.lastTradeDate<date)
    return 'ZERO_TRADES_REPORTED';
  const b=stat.bar;
  if(stat.status!=='TRADED'||stat.lastTradeDate!==date||row.trades<=0||row.volume<row.trades||
     b?.date!==date||b.volume!==row.volume||b.close!==Number(row.last)||
     ![b.low,b.high,b.open,b.close].every(n=>Number.isFinite(n)&&n>0&&n>=b.low&&n<=b.high))
    return 'STATS_PRICE_REVIEW';
  return 'STATS_RANGE_CHECKED';
}

// Source snapshots stay outside the repository. Never persist price or volume fields.
export async function review(dir,date,now=new Date()) {
  candidateCollectionMarkets();
  const raw=await readFile(join(dir,'shares'));
  const all=listings(raw.toString(),date);
  let stats,statsHash;
  try {
    const file=await readFile(join(dir,'stats'));
    statsHash=hash(file);
    const html=file.toString();
    if(html.match(/name="start"[^>]*data-value="([0-9-]+)"/i)?.[1]!==date) throw Error('STATS_PERIOD');
    stats=parseBalticStatistics(html,date);
    const ids=[...html.matchAll(/\/instrument\/([A-Z0-9]{12})\/trading/g)].map(m=>m[1]);
    for(const id of stats.keys()) if(ids.filter(v=>v===id).length!==1) stats.delete(id);
  } catch(e) {if(e.code!=='ENOENT') throw e;}
  const markets=[];
  for(const plan of europeAdmissionPlan.markets.filter(m=>m.adapter==='baltic-session')){
    const {mic}=plan;
    const cal=sessionCalendar(mic,date);
    if(!cal.open) {markets.push({mic,status:'HOLIDAY'});continue;}
    if(date>latestClosedSession(mic,now)) throw Error('UNFINISHED_SESSION');
    const {shares}=JSON.parse(await readFile(plan.inventoryFile));
    const local=all.filter(r=>r.mic===mic);
    const checks=[],repairs=[];
    for(const row of local){
      let page;
      try {page=await readFile(join(dir,row.isin),'utf8');}
      catch(e){if(e.code!=='ENOENT')throw e;}
      const primary=check(row,shares,page,date);
      const status=stats&&['IDENTITY_OR_DATE_MISSING','MISSING_INSTRUMENT_PAGE'].includes(primary)
        ?fallback(row,stats.get(row.isin),date):primary;
      const item={isin:row.isin,status,primary,sha256:page?hash(page):null};
      if(['LAST_AND_RANGE_CHECKED','STATS_RANGE_CHECKED'].includes(status)) checks.push(item);
      else repairs.push(item);
    }
    for(const s of shares) if(!local.some(r=>r.isin===s.isin))
      repairs.push({isin:s.isin,status:'MISSING_FROM_LIST'});
    markets.push({mic,status:local.length?'PARTIAL':'MISSING_LIST',checks,repairs});
  }
  return {date,markets,statsHash,statsSource:'https://nasdaqbaltic.com/statistics/en/statistics/stats_json',listHash:hash(raw),archived:0,admitted:0,publication:false,
    terms:'https://nasdaqbaltic.com/disclaimer/',
    next:'Verify issuer, primary listing, official close and use rights. Zero reports do not establish no trade.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await review(process.argv[2],process.argv[3])));
