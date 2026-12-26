import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseAthensDay} from '../../research/admission/athens/day-file.mjs';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';
import {classify} from './malta-statistics.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

export function athens(row,symbol){
  if(!row) return 'MISSING';
  if(row.ticker!==symbol) return 'IDENTITY_REVIEW';
  if(row.status==='NO_EXECUTION_REPORTED') return 'ZERO_VOLUME_REVIEW';
  if(row.status!=='EXECUTION_REPORTED'||row.volume<row.trades) return 'CONFLICT';
  if(row.close<row.low||row.close>row.high) return 'CLOSE_OUTSIDE_RANGE';
  return 'PAIR_REQUIRES_PROOF';
}

function malta(bytes,date,now){
  const decoder=fileURLToPath(new URL('./malta-statistics.py',import.meta.url));
  let rows;
  try{
    rows=JSON.parse(execFileSync('python3',[decoder],{input:bytes,timeout:30000,
      maxBuffer:16000000,stdio:['pipe','pipe','ignore']}));
  }catch{throw Error('MALTA_WORKBOOK');}
  const book=new Map(),latest=latestClosedSession('XMAL',now),days=new Set();
  for(const [day,symbol,market,...values] of rows){
    if(!days.has(day)){
      if(!day.startsWith('2026-')||day>latest||!sessionCalendar('XMAL',day).open)
        throw Error('MALTA_SESSION');
      days.add(day);
    }
    if(day!==date||market!==510) continue;
    if(!symbol) throw Error('MALTA_SYMBOL');
    if(!book.has(symbol)) book.set(symbol,[]);
    book.get(symbol).push(values);
  }
  if(!book.size) throw Error('MALTA_DAY_ABSENT');
  return book;
}

export function mediterraneanRows(mic,date,bytes,shares,now){
  const greek=mic==='XATH';
  const book=greek?parseAthensDay(bytes,{mic,date}).byIsin:malta(bytes,date,now);
  if(greek&&[...book.keys()].some(id=>!isValidIsin(id))) throw Error('ATHENS_ISIN');
  const unmatched=new Set(book.keys()),symbols=new Set(),ids=new Set();
  const review=shares.map(({isin,symbol,currency:unit,mic:venue,segment})=>{
    if(venue!==mic||!symbol||!segment||symbols.has(symbol)||ids.has(isin))
      throw Error('MED_CATALOG');
    symbols.add(symbol);
    ids.add(isin);
    const key=greek?isin:symbol,row=book.get(key);
    let status=greek?athens(row,symbol):classify(row??[]);
    if(status==='ZERO_REPORTED') status='ZERO_VOLUME_REVIEW';
    if(row&&unit!=='EUR') status='CURRENCY_REVIEW';
    if(!['IDENTITY_REVIEW','CURRENCY_REVIEW','DUPLICATE'].includes(status)) unmatched.delete(key);
    return {market:mic,mic,isin,symbol,segment,unit,date,status};
  });
  const unbound=[...unmatched].reduce((n,k)=>n+(greek?1:book.get(k).length),0);
  return {review,unbound};
}
