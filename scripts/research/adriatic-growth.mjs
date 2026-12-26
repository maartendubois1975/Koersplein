import {createHash} from 'node:crypto';
import {inspectCapture} from './adriatic-replay.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';

export const parentMarkets=Object.freeze({XZAP:'XZAG',XLJM:'XLJU'});
// The parent calendar limits replay. It cannot prove a growth session or no trade.
export function checkGrowth(mic,date,{bytes,inventory,record},now){
  const parent=parentMarkets[mic];
  if(!Object.hasOwn(parentMarkets,mic)||date<'2026-12-21'||!sessionCalendar(parent,date).open||
    date>latestClosedSession(parent,now))throw Error('GROWTH_DATE');
  if(record?.market!==mic||record.session!==date||!Buffer.isBuffer(inventory)||inventory.length>4000000||
    createHash('sha256').update(inventory).digest('hex')!==record.inventory)throw Error('GROWTH_EVIDENCE');
  const rows=inspectCapture(mic,date,{url:record.source,sha256:record.sha256},bytes);
  const list=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inventory));
  if(!Array.isArray(list)||!list.length)throw Error('GROWTH_LIST');
  const seen=new Set(),counts={},segments={};
  for(const line of list){
    const {isin,symbol,currency,segment,model}=line;
    const scope=mic==='XZAP'?segment==='SS'&&['CT','CTLL'].includes(model):
      ['N','O'].includes(segment)&&model==='AUCT';
    if(line.mic!==mic||line.date!==date||currency!=='EUR'||!scope||!isValidIsin(isin)||
      typeof symbol!=='string'||!symbol.trim()||symbol!==symbol.trim()||seen.has(isin))throw Error('GROWTH_LINE');
    seen.add(isin);
    const row=rows.get(isin);
    const status=!row?'MISSING':['symbol','currency','segment','model'].some(k=>row[k]!==line[k])?
      'IDENTITY_REVIEW':row.status==='CHECKED'?'PAIR_REQUIRES_PROOF':
      row.status==='ZERO_REPORTED'?'ZERO_VOLUME_REVIEW':row.status;
    counts[status]=(counts[status]??0)+1;
    segments[segment]=(segments[segment]??0)+1;
  }
  const unbound=[...rows.keys()].filter(id=>!seen.has(id)).length;
  return {mic,date,counts,segments,unbound,status:'UNARCHIVED',sha256:record.sha256,inventory:record.inventory,
    calendarBasis:parent,missingArchive:['segmentCalendar','automatedAccess','businessRetention','officialFields'],
    archiveWrite:false,modelInput:false,publicationApproved:false};
}
