// Offline only. ISIN and currency alone cannot prove the trading line.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

// Cache decoded, price-free rows only within one replay. Recheck all dates on each use.
const monthly=new WeakMap();
export function centralRows(mic,date,bytes,shares,now,batch={}){
  const previous=mic==='XSWX'&&monthly.get(batch);
  const unit=mic==='XWAR'?'PLN':'CHF';
  const latest=latestClosedSession(mic,now);
  let rows;
  try{
    rows=previous&&previous.bytes.equals(bytes)?previous.rows:JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./central-day.py',import.meta.url)),mic,'--wide'],
      {input:bytes,timeout:20000,maxBuffer:8000000,stdio:['pipe','pipe','ignore']}));
  }catch{throw Error('CENTRAL_FILE');}
  if(mic==='XSWX'&&rows!==previous?.rows) monthly.set(batch,{bytes:Buffer.from(bytes),rows});
  const byId=new Map(),sessions=new Map();
  let observed=0;
  const valorIds=new Map();
  for(const [day,isin,currency,status,segment,valor] of rows){
    if(typeof day!=='string'||(mic==='XWAR'?day!==date:day.slice(0,7)!==date.slice(0,7))||
       day>latest||!/^\d{4}-\d\d-\d\d$/.test(day)) throw Error('CENTRAL_DATE');
    if(!sessions.has(day)) sessions.set(day,sessionCalendar(mic,day).open);
    if(!sessions.get(day)) throw Error('CENTRAL_CLOSED');
    if(day!==date) continue;
    observed++;
    if(mic==='XSWX'&&valor){
      if(!valorIds.has(valor))valorIds.set(valor,new Set());
      valorIds.get(valor).add(isin);
    }
    if(!isValidIsin(isin)) continue;
    if(!byId.has(isin)) byId.set(isin,[]);
    byId.get(isin).push({currency,status,segment,valor});
  }
  if(!observed) throw Error('CENTRAL_ABSENT');
  const catalog=Map.groupBy(shares,s=>s.isin);
  const gaps={invalidIsin:observed,unknown:0,duplicateSource:0,catalogReview:0};
  for(const [isin,lines] of byId){
    gaps.invalidIsin-=lines.length;
    const entries=catalog.get(isin);
    if(!entries) gaps.unknown+=lines.length;
    else if(entries.length!==1||!entries[0].symbol?.trim()||entries[0].mic!==mic) gaps.catalogReview+=lines.length;
    else if(lines.length>1) gaps.duplicateSource+=lines.length;
  }
  let bound=0;
  const review=shares.map(({isin,symbol,currency,mic:venue,segment})=>{
    const lines=byId.get(isin)??[];
    const source=lines[0];
    let status='MISSING';
    if(catalog.get(isin).length!==1||!symbol?.trim()||venue!==mic) status='CATALOG_IDENTITY_REVIEW';
    else if(lines.length>1) status='AMBIGUOUS_LINE';
    else if(source){
      bound++;
      if(currency!==unit||source.currency!==unit) status='CURRENCY_REVIEW';
      else if(mic==='XSWX'&&(!source.segment?.trim()||segment&&segment!==source.segment)) status='SEGMENT_REVIEW';
      else if(source.status==='CHECKED') status='LINE_PROOF_REQUIRED';
      else if(source.status==='ZERO_REPORTED') status='ZERO_VOLUME_REVIEW';
      else status=source.status;
    }
    let valorCheck;
    if(mic==='XSWX'&&source&&lines.length===1){
      const v=source.valor;
      valorCheck=!v?'VALOR_MISSING':!/^[1-9]\d*$/.test(v)?'VALOR_INVALID':
        valorIds.get(v).size!==1?'VALOR_COLLISION':!/^\d+$/.test(symbol)?'VALOR_UNBOUND':
        symbol===v?'VALOR_MATCH':'VALOR_CONFLICT';
      if(status==='LINE_PROOF_REQUIRED'&&['VALOR_INVALID','VALOR_COLLISION','VALOR_CONFLICT'].includes(valorCheck))
        status=valorCheck;
    }
    return {...(valorCheck?{valorCheck}:{}),market:mic,mic,isin,symbol,unit:currency,date,status,
      segment:segment??(lines.length===1&&['Blue Chip Shares','Mid & Small Cap Shares','Sparks Shares'].includes(source.segment)?source.segment:null)};
  });
  const unbound=observed-bound;
  if(Object.values(gaps).reduce((n,x)=>n+x,0)!==unbound) throw Error('CENTRAL_ACCOUNTING');
  return {review,unbound,gaps};
}
