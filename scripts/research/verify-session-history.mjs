// Private per-company replay, no raw quotes in the output.
import {readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {dailyState,listingIdentity,validSessionDate} from '../../daily-session-view.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

const read=file=>JSON.parse(readFileSync(file));
export const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');

export function verifyBar(identity,row,history,date) {
  const instrument=history?.instrument;
  if(history&&(!instrument||['isin','mic'].some(k=>identity[k]!==instrument[k])))
    return 'ARCHIVE_IDENTITY';
  const bars=history?history.bars.filter(b=>b.date===date):[];
  if(bars.length>1) return 'DUPLICATE_BAR';
  if(row?.status!=='TRADED'){
    if(bars.length) return 'UNEXPECTED_BAR';
    return ['NO_TRADES','NOT_LISTED'].includes(row?.status)?row.status:'MISSING';
  }
  if(!bars.length) return 'ABSENT_BAR';
  if(!/^[A-Z]{3}$/.test(instrument.currency??'')) return 'ARCHIVE_CURRENCY';
  if(row.bar?.date!==date||!['open','close'].every(k=>Number.isFinite(row.bar[k])&&
    row.bar[k]>0&&row.bar[k]===bars[0][k])) return 'PRICE_CONFLICT';
  if(!Number.isSafeInteger(row.bar.volume)||row.bar.volume<=0) return 'UNCONFIRMED_VOLUME';
  if(row.bar.volume!==bars[0].volume) return 'VOLUME_CONFLICT';
  return 'VERIFIED';
}

export async function replay(end) {
  if(!validSessionDate(end)) throw Error('DATE');
  const rows=[];
  for(const {mic,shares} of await approvedCompanyUniverse()){
    const root='data/daily-sessions/'+mic;
    const start=readdirSync(root).filter(x=>/^\d{4}-\d\d-\d\d\.json$/.test(x)).sort()[0].slice(0,10);
    if(start>end||!sessionCalendar(mic,end).open) throw Error('SESSION');
    const days=[];
    for(let t=Date.parse(start);t<=Date.parse(end);t+=86400000){
      const date=new Date(t).toISOString().slice(0,10);
      if(!sessionCalendar(mic,date).open) continue;
      const snapshot=read(root+'/'+date+'.json');
      if(snapshot.market!==mic||snapshot.session!==date||
        new Set(snapshot.results.map(r=>r.mic+':'+r.isin)).size!==snapshot.results.length)
        throw Error('SNAPSHOT_SCOPE');
      days.push(snapshot);
    }
    for(const share of shares){
      const current=listingIdentity(share,mic,end);
      const item={market:mic,listing:current.storageKey,symbol:current.symbol,name:current.name,
        first:null,last:null,verified:0,noTrades:0,notListed:0,repairs:[]};
      const archive=new Map();
      for(const snapshot of days){
        const date=snapshot.session;
        const id=listingIdentity(share,mic,date);
        if(!/^[A-Z0-9]{4}:[A-Z0-9]{12}$/.test(id.storageKey)) throw Error('LISTING');
        if(!archive.has(id.storageKey)){
          try { archive.set(id.storageKey,read('data/history/'+id.storageKey+'.json')); }
          catch(e){ if(e.code!=='ENOENT') throw e; archive.set(id.storageKey,null); }
        }
        const history=archive.get(id.storageKey);
        const row=dailyState(snapshot,share,mic);
        const status=verifyBar(id,row,history,date);
        if(date===end){
          item.latest=status;
          item.archiveCurrency=status==='VERIFIED'?history.instrument.currency:null;
        }
        if(status==='VERIFIED'){ item.first??=date;item.last=date;item.verified++; }
        else if(status==='NO_TRADES') item.noTrades++;
        else if(status==='NOT_LISTED') item.notListed++;
        else item.repairs.push({date,listing:id.storageKey,status});
      }
      rows.push(item);
    }
  }
  return rows;
}

export function summary(rows){
  const markets={};
  for(const [mic,items] of Object.entries(Object.groupBy(rows,r=>r.market))){
    const dates=items.flatMap(r=>[r.first,r.last]).filter(Boolean).sort();
    const counts=list=>Object.fromEntries(Object.entries(Object.groupBy(list,x=>x)).map(([k,v])=>[k,v.length]));
    markets[mic]={companies:items.length,withHistory:items.filter(r=>r.verified).length,
      first:dates[0]??null,last:dates.at(-1)??null,verified:items.reduce((s,r)=>s+r.verified,0),
      latest:counts(items.map(r=>r.latest)),repairs:counts(items.flatMap(r=>r.repairs.map(x=>x.status)))};
  }
  return {markets,rowsSha256:digest(rows)};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=await replay(process.argv[2]);
  console.log(JSON.stringify(process.argv.includes('--details')?rows:summary(rows),null,2));
}
