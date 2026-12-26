// Existing Koersplein data only. GET, in-memory checks, no approval or price export.
import {wide} from './market-wide-sessions.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';
import {storageIdentityResolver} from '../cloudflare/storage-identity.mjs';
import {validateBars} from '../history/bars.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

const origin='https://koersplein.maarten-dubois1975.workers.dev/api/history/';
const hash=b=>createHash('sha256').update(b).digest('hex');
async function get(name){
  const {stdout}=await promisify(execFile)('curl',['-fsS','--max-time','35','--max-filesize','10000000',origin+encodeURIComponent(name)],{encoding:'buffer',maxBuffer:10000000});
  return stdout;
}
export function identify(s,key,row,today){
  if(!row) return 'ABSENT';
  if(!isValidIsin(s.isin)||!s.symbol||!s.mic||![s.isin,s.mic+':'+s.isin].includes(key)||
    row.mic!==s.mic||row.symbol!==s.symbol||![key,s.isin].includes(row.isin)) return 'IDENTITY_REVIEW';
  if(!validSessionDate(row.firstDate)||!validSessionDate(row.lastDate)||row.firstDate>row.lastDate||
     row.lastDate>today||!Number.isSafeInteger(row.recordCount)||row.recordCount<=0) return 'INDEX_REVIEW';
  return 'EXACT_INDEX';
}
export function verifySeries({s,key,row},payload,today){
  if(identify(s,key,row,today)!=='EXACT_INDEX') return 'IDENTITY_REVIEW';
  const i=payload?.instrument,b=payload?.bars;
  if(!i||i.mic!==s.mic||i.symbol!==s.symbol||![key,s.isin].includes(i.isin)) return 'IDENTITY_REVIEW';
  if(!Array.isArray(b)||b.length!==row.recordCount) return 'COUNT_REVIEW';
  const sorted=validateBars(b);
  if(sorted.length!==b.length||sorted[0].date!==row.firstDate||sorted.at(-1).date!==row.lastDate||
    sorted.some(r=>!Number.isFinite(r.high)||!Number.isFinite(r.low))) return 'BAR_REVIEW';
  if(!/^[A-Z]{3}$/.test(s.currency)||s.currency!==i.currency) return 'UNIT_REVIEW';
  if(sorted.some(r=>!Number.isSafeInteger(r.volume)||r.volume<=0)) return 'VOLUME_REVIEW';
  return 'STRUCTURAL_ONLY';
}

const line=r=>JSON.stringify([r.mic,r.isin,r.symbol]);
export function compareDays(targets,details){
  const legacy=new Map(targets.map(({s,row})=>[line(s),{currency:s.currency,last:row.lastDate}]));
  const sessions={};
  for(const [date,rows] of Map.groupBy(details,x=>x.date)){
    const seen=new Set();
    const counts=sessions[date]={verified:0,afterLegacy:0,unmatched:0,unitReview:0,overlapReview:0,noTrades:0};
    for(const r of rows){
      const id=line(r);
      if(seen.has(id)) throw Error('DUPLICATE_DAY_LINE');
      seen.add(id);
      if(r.status==='NO_TRADES') counts.noTrades++;
      if(r.status!=='VERIFIED') continue;
      counts.verified++;
      const old=legacy.get(id);
      if(!old) counts.unmatched++;
      else if(!old.currency||r.unit!==old.currency) counts.unitReview++;
      else if(old.last<date) counts.afterLegacy++;
      else counts.overlapReview++;
    }
  }
  return sessions;
}
export function requestedMarkets(args){
  if(args.some(m=>!/^X[A-Z0-9]{3}$/.test(m))||new Set(args).size!==args.length)
    throw Error('MARKET_SCOPE');
  return new Set(args);
}
async function run(){
  const requested=requestedMarkets(process.argv.slice(2));
  const today=new Date().toISOString().slice(0,10);
  const bytes=await get('manifest.json'),{instruments}=JSON.parse(bytes);
  const records=Object.entries(instruments).map(([isin,row])=>({...row,isin}));
  if(!records.length) throw Error();
  const daily=await wide(new Date());
  const resolve=storageIdentityResolver(records),markets={},queue=[];
  for(const name of readdirSync('data').filter(n=>/^euronext-[a-z]+\.json$/.test(n)).sort()){
    const raw=readFileSync('data/'+name),{mic,shares}=JSON.parse(raw);
    if(markets[mic]||!shares.length) throw Error();
    const counts={},targets=[];
    const seen=new Set();
    for(const share of shares){
      const s={...share,mic:share.mic||mic};
      const key=resolve(s),row=key&&instruments[key];
      const status=identify(s,key,row,today);
      counts[status]=(counts[status]??0)+1;
      if(status==='EXACT_INDEX'){
        if(seen.has(key)) throw Error();
        seen.add(key);
        targets.push({s,key,row});
      }
    }
    const market=markets[mic]={catalog:hash(raw),lines:shares.length,counts,sessions:compareDays(targets,daily.details.filter(r=>r.market===mic)),sample:[]};
    // Keep requests small. This sample never stands in for market coverage.
    for(const target of selectSeries(requested,mic,targets))
      queue.push({target,market});
  }
  if([...requested].some(m=>!markets[m])||Object.keys(markets).length!==31) throw Error();
  for(let n=0;n<queue.length;n+=3){
    await Promise.all(queue.slice(n,n+3).map(async({target,market})=>{
      const result={keyHash:hash(target.key)};
      market.sample.push(result);
      try{
        const data=await get(target.key);
        result.sha256=hash(data);
        result.status=verifySeries(target,JSON.parse(data),today);
        if(result.status==='STRUCTURAL_ONLY'){
          const {firstDate,lastDate,recordCount}=target.row;
          Object.assign(result,{firstDate,lastDate,recordCount});
        }
      }catch{result.status='READ_FAILED';}
    }));
  }
  console.log(JSON.stringify({today,manifest:hash(bytes),daily:daily.summary.detailsSha256,scope:requested.size?'INTERNAL_SELECTED_MARKETS':'INTERNAL_INDEX_AND_SMALL_SERIES_SAMPLE',selected:[...requested],
    newPairs:0,publicationApproved:false,modelInput:false,markets},null,2));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  run().catch(()=>{console.error('INTERNAL_HISTORY_CHECK_FAILED');process.exitCode=1;});

export function selectSeries(requested,mic,targets){
  if(requested.size)return requested.has(mic)?targets:[];
  return targets.slice().sort((a,b)=>a.row.recordCount-b.row.recordCount).slice(0,2);
}
