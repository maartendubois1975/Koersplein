import {historyCoverage} from './board-history.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {loadRetainedChartArchive,retainedChartDirectory,retainedChartReviewFile,chartSourceHash} from '../history/retained-chart-archive.mjs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {listingIdentity,validSessionDate} from '../../daily-session-view.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {checkEurope,reconcile} from './europe-pair-check.mjs';
import {wide,readWideInputs} from './market-wide-sessions.mjs';
import {gaps} from './archive-line-gaps.mjs';

export function units(id,old,current,date){
  if(!old) return 'NO_SNAPSHOT';
  for(const item of [old,current]){
    if(item?.mic!==id.mic||![id.storageKey,id.isin].includes(item.isin)||item.symbol!==id.symbol)
      return 'IDENTITY_REVIEW';
  }
  if(!/^[A-Z]{3}$/.test(old.currency)||current.currency!==old.currency) return 'UNIT_REVIEW';
  if(!validSessionDate(date)) throw Error('DATE');
  return 'SAME_CURRENCY';
}
// Shared by the offline reader and the generator. No adjusted-close substitution.
export function checkChart(doc,meta){
  const {instrument:i,bars,coverage:c}=doc;
  if(!i||i.symbol!==meta.symbol||i.mic!==meta.mic||i.currency!==meta.currency||
    ![meta.isin,meta.mic+':'+meta.isin].includes(i.isin)) throw Error('CHART_IDENTITY');
  if(!Array.isArray(bars)||!bars.length||bars.length!==meta.records||
     (c?.records??c?.recordCount)!==bars.length||bars[0].date!==c.firstDate||
     bars.at(-1).date!==c.lastDate||c.lastDate>meta.through)throw Error('CHART_SCOPE');
  let prior='',usable=0,noVolume=0;
  const points=[];
  for(const b of bars){
    if(!/^\d{4}-\d\d-\d\d$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||
      new Date(b.date).toISOString().slice(0,10)!==b.date||b.date<=prior)throw Error('CHART_ORDER');
    prior=b.date;
    const valid=[b.open,b.high,b.low,b.close].every(n=>Number.isFinite(n)&&n>0&&n>=b.low&&n<=b.high);
    const volume=Number.isSafeInteger(b.volume)&&b.volume>0;
    if(valid&&!volume)noVolume++;
    const pair=valid&&volume?[b.open,b.close]:null;
    if(pair)usable++;
    points.push({date:b.date,pair});
  }
  return {points,usable,noVolume,invalid:bars.length-usable-noVolume};
}

const key=(m,d,id)=>JSON.stringify([m,d,id]);
export function archiveDays(market,latest,names){
  if(!validSessionDate(latest)||!sessionCalendar(market,latest).open) throw Error('BOARD_DATE');
  const dates=names.filter(n=>/^\d{4}-\d\d-\d\d\.json$/.test(n)).map(n=>n.slice(0,10)).filter(d=>d<=latest).sort();
  if(dates.some(d=>!validSessionDate(d)||!sessionCalendar(market,d).open)) throw Error('BOARD_CLOSED');
  const days=[];
  for(let t=Date.parse(dates[0]);t<=Date.parse(latest);t+=86400000){
    const d=new Date(t).toISOString().slice(0,10);
    if(sessionCalendar(market,d).open) days.push(d);
  }
  return days;
}
export function coverage(rows,plans){
  const sessions=new Map();
  for(const [market,plan] of Object.entries(plans)){
    const dates=plan.sessions.slice(-2).map(s=>s.date);
    for(const date of dates.length?dates:[null]){
      const key=JSON.stringify([market,date]);
      if(sessions.has(key))throw Error('DUPLICATE_SESSION');
      sessions.set(key,{market,date,total:0,pairs:0,noTrades:0,review:0,absent:0});
    }
  }
  for(const row of rows){
    const summary=sessions.get(JSON.stringify([row.market,row.date]));
    if(!summary)continue;
    summary.total++;
    if(row.status==='VERIFIED')summary.pairs++;
    else if(row.status==='NO_TRADES')summary.noTrades++;
    else if(row.status==='NOT_LISTED')summary.absent++;
    else summary.review++;
  }
  return [...sessions.values()].sort((a,b)=>b.review-a.review||a.market.localeCompare(b.market));
}

export async function build(now,args=[]){
  const {inputs,regional}=readWideInputs(args);
  const archive=await checkEurope(now),broad=await wide(now,inputs,regional);
  const pending=gaps(archive,broad).summary.pending;
  const retained=await loadRetainedChartArchive({directory:retainedChartDirectory,reviewFile:retainedChartReviewFile});
  if(!retained) throw Error('NO_RETAINED_ARCHIVE');
  const charts=[],files={},rows=[],seen=new Set(),cache=new Map();
  for(const [market,plan] of Object.entries(archive.summary.markets)){
    if(!plan.operationalRegister) continue;
    const catalog=await loadCompanyCatalog(market),{shares}=catalog;
    const series=new Map();
    function history(id){
      if(!series.has(id)){
        try{series.set(id,JSON.parse(readFileSync('data/history/'+id+'.json')));}
        catch(error){if(error.code!=='ENOENT')throw error;series.set(id,null);}
      }
      return series.get(id);
    }
    const names=readdirSync('data/daily-sessions/'+market);
    const latest=plan.sessions.at(-1).session;
    const days=new Set([...plan.sessions.map(r=>r.session),...archiveDays(market,latest,names)]);
    for(const date of [...days].sort().reverse()){
      const ids=new Map(shares.map(s=>{
        const id=listingIdentity(s,market,date);
        return [id.storageKey,{s,id}];
      }));
      const path=market+'/'+date+'.json';
      const raw=names.includes(date+'.json')?readFileSync('data/daily-sessions/'+path):null;
      const snapshot=raw?JSON.parse(raw):null;
      const source=reconcile(catalog,date,snapshot,history).details;
      const recent=archive.details.filter(r=>r.market===market&&r.date===date);
      if(recent.length&&JSON.stringify(recent)!==JSON.stringify(source))throw Error('BOARD_DRIFT');
      if(source.some(r=>r.status==='VERIFIED')) files[path]=chartSourceHash(raw);
      for(const row of source){
        const {id,s}=ids.get(row.listing);
        const k=key(market,date,row.listing);
        if(seen.has(k)||row.symbol!==id.symbol) throw Error('BOARD_LINE');
        seen.add(k);
        const entry={market,date,mic:id.mic,isin:id.isin,symbol:id.symbol,status:row.status};
        if(row.status==='VERIFIED'){
          const proof=retained.lookup(s,id);
          if(!cache.has(row.listing)){
            const current=history(row.listing).instrument;
            const doc=proof?await retained.read(proof):null;
            const old=doc?.instrument??null;
            if(units(id,old,current,date)==='SAME_CURRENCY'){
              const meta={market,mic:id.mic,isin:id.isin,symbol:id.symbol,currency:current.currency,
                file:proof.storageId+'.json.gz',sha256:proof.sourceSha256,records:proof.records,through:latest};
              const {usable,noVolume,invalid}=checkChart(doc,meta);
              charts.push({...meta,packed:chartSourceHash(readFileSync(retainedChartDirectory+'/'+meta.file)),usable,noVolume,invalid,first:doc.coverage.firstDate,last:doc.coverage.lastDate});
            }
            cache.set(row.listing,{old,current});
          }
          const {old,current}=cache.get(row.listing);
          entry.unit=current.currency;
          entry.history=units(id,old,current,date);
        }
        rows.push(entry);
      }
    }
  }
  for(const r of broad.details){
    if(seen.has(key(r.market,r.date,r.mic+':'+r.isin))) continue;
    if(r.status==='VERIFIED') throw Error('UNMATCHED_PAIR');
    const {market,date,mic,isin,symbol,status}=r;
    rows.push({market,date,mic,isin,symbol,status,openCheck:r.openCheck,closeCheck:r.closeCheck,valorCheck:r.valorCheck,segment:r.segment,book:r.book,unit:r.unit});
  }
  const markets=Object.keys(broad.summary.markets).sort();
  if(markets.length!==31) throw Error('MARKET_COUNT');
  for(const market of markets){
    const plan=broad.summary.markets[market];
    if(plan.sessions.length) continue;
    const source=JSON.parse(readFileSync('data/europe-admission-plan.json')).markets.find(m=>m.mic===market);
    if(!source||!/^data\/euronext-[a-z]+\.json$/.test(source.inventoryFile)) throw Error('CALENDAR_SCOPE');
    const raw=readFileSync(source.inventoryFile);
    const catalog=JSON.parse(raw);
    if(chartSourceHash(raw)!==plan.inventory||catalog.mic!==market||catalog.shares.length!==plan.lines)
      throw Error('CALENDAR_INVENTORY');
    for(const {mic,isin,symbol} of catalog.shares)
      rows.push({market,mic,isin,symbol,date:null,status:'CALENDAR_BLOCKED'});
  }
  const summary=coverage(rows,broad.summary.markets);
  for(const entry of summary){
    const plan=broad.summary.markets[entry.market];
    const day=plan.sessions.find(s=>s.date===entry.date);
    if(!day?.evidence)continue;
    const proof=day.evidence;
    if([proof.archiveWrite,proof.collectionAuthorized,proof.modelInput,proof.publicationApproved].some(v=>v!==false)
       ||!(/^[a-f0-9]{64}$/.test(day.sourceDigest))||entry.pairs)throw Error('BOARD_IMPORT_SCOPE');
    entry.input={sha256:day.sourceDigest,inventory:plan.inventory,
      candidates:(day.counts.PAIR_REQUIRES_PROOF??0)+(day.counts.LINE_PROOF_REQUIRED??0),
      unbound:day.unbound??null,archiveWrite:false};
  }
  return {history:historyCoverage(markets,rows),coverage:summary,markets,charts,files,rows,pending,asOf:now.toISOString(),newPairs:0};
}
export function render(report){
  const template=readFileSync(new URL('./internal-board.html',import.meta.url),'utf8');
  return template.replace('/*CHECK*/',()=>checkChart.toString()).replace('/*REPORT*/',()=>JSON.stringify(report).replaceAll('<','\\u003c'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=await build(new Date(),process.argv.slice(3));
  const pairs=report.rows.filter(r=>r.status==='VERIFIED');
  console.log(report.markets.length,report.rows.length,pairs.length,report.pending,
    Object.entries(Object.groupBy(pairs,r=>r.history)).map(([k,v])=>[k,v.length]));
  if(process.argv[2]) writeFileSync(process.argv[2],render(report),{mode:0o600,flag:'wx'});
}
