// Offline only. ISIN and currency alone cannot prove the trading line.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

export function centralRows(mic,date,bytes,shares,now){
  const unit=mic==='XWAR'?'PLN':'CHF';
  const latest=latestClosedSession(mic,now);
  let rows;
  try{
    rows=JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./central-day.py',import.meta.url)),mic,'--wide'],
      {input:bytes,timeout:20000,maxBuffer:8000000,stdio:['pipe','pipe','ignore']}));
  }catch{throw Error('CENTRAL_FILE');}
  const byId=new Map(),sessions=new Map();
  let observed=0;
  for(const [day,isin,currency,status,segment] of rows){
    if(typeof day!=='string'||(mic==='XWAR'?day!==date:day.slice(0,7)!==date.slice(0,7))||
       day>latest||!/^\d{4}-\d\d-\d\d$/.test(day)) throw Error('CENTRAL_DATE');
    if(!sessions.has(day)) sessions.set(day,sessionCalendar(mic,day).open);
    if(!sessions.get(day)) throw Error('CENTRAL_CLOSED');
    if(day!==date) continue;
    observed++;
    if(!isValidIsin(isin)) continue;
    if(!byId.has(isin)) byId.set(isin,[]);
    byId.get(isin).push({currency,status,segment});
  }
  if(!observed) throw Error('CENTRAL_ABSENT');
  const unique=new Set(shares.map(s=>s.isin));
  let bound=0;
  const review=shares.map(({isin,symbol,currency,mic:venue,segment})=>{
    const lines=byId.get(isin)??[];
    const source=lines[0];
    let status='MISSING';
    if(unique.size!==shares.length||!symbol||venue!==mic) status='CATALOG_IDENTITY_REVIEW';
    else if(lines.length>1) status='AMBIGUOUS_LINE';
    else if(source){
      bound++;
      if(currency!==unit||source.currency!==unit) status='CURRENCY_REVIEW';
      else if(source.status==='CHECKED') status='LINE_PROOF_REQUIRED';
      else if(source.status==='ZERO_REPORTED') status='ZERO_VOLUME_REVIEW';
      else status=source.status;
    }
    return {market:mic,mic,isin,symbol,unit:currency,date,status,
      segment:segment??(lines.length===1&&['Blue Chip Shares','Mid & Small Cap Shares','Sparks Shares'].includes(source.segment)?source.segment:null)};
  });
  return {review,unbound:observed-bound};
}
