import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {compareClose,compareAuction} from './gcf-close.mjs';
// A technical match never bypasses the existing BOUND or archive gates.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {europeAdmissionPlan} from '../history/europe-admission.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {classify} from './nordic-day-review.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

export const currencies=Object.freeze({XSTO:'SEK',XCSE:'DKK',XHEL:'EUR',XICE:'ISK'});
const growth={XSTO:'SSME',XCSE:'DSME',XHEL:'FSME',XICE:'FNIS'};
const sha=b=>createHash('sha256').update(b).digest('hex');
export function orderBooks(mic){
  if(!Object.hasOwn(currencies,mic)) throw Error('NORDIC_MARKET');
  const ref=europeAdmissionPlan.markets.find(x=>x.mic===mic).bookReview;
  const raw=readFileSync(ref.file);
  if(sha(raw)!==ref.sha256) throw Error('BOOK_REVIEW_CHANGED');
  const {listings}=JSON.parse(raw).markets[mic];
  const books=new Map();
  for(const line of listings){
    if(![mic,growth[mic]].includes(line.market)||!line.book||books.has(line.book)) throw Error('BOOK_SCOPE');
    books.set(line.book,line);
  }
  return {books,inventory:ref.sha256};
}

export function inspectWide(mic,bytes,now){
  return inspectDays(mic,bytes,closedWindow(mic,now));
}

export function replayNordic(mic,bytes,now,reference){
  if(!Object.hasOwn(currencies,mic)||!Buffer.isBuffer(bytes)||bytes.length>32000000)throw Error('NORDIC_INPUT');
  const rows=JSON.parse(bytes);
  if(!Array.isArray(rows)||!rows.length)throw Error('NORDIC_EMPTY');
  const latest=latestClosedSession(mic,now);
  const days=[...new Set(rows.map(r=>r.date))];
  for(const date of days){
    if(typeof date!=='string'||date<'2026-12-21'||date>latest||!sessionCalendar(mic,date).open)
      throw Error('NORDIC_DATE');
  }
  const result=inspectDays(mic,bytes,days,rows);
  if(reference!==undefined)attachAdditional(result,rows,reference);
  return result;
}

function inspectDays(mic,bytes,days,rows=JSON.parse(bytes)){
  const {books,inventory}=orderBooks(mic);
  if(!Array.isArray(rows)) throw Error('ROWS');
  const seen=new Map(),supplied=new Set(),unknown=new Map();
  let unbound=0;
  for(const r of rows){
    if(![mic,growth[mic]].includes(r?.mic)||!days.includes(r.date)) throw Error('SESSION_SCOPE');
    supplied.add(r.date);
    if(!books.has(r.book)){unbound++;unknown.set(r.date,(unknown.get(r.date)??0)+1);continue;}
    const id=r.date+'|'+r.book;
    seen.set(id,seen.has(id)?null:r);
  }
  const sessions=days.map(date=>({date,unbound:unknown.get(date)??0,supplied:supplied.has(date),review:Array.from(books.values(),line=>{
    const id=date+'|'+line.book,row=seen.get(id);
    return compareLine(mic,date,line,row,seen.has(id));
  })}));
  return {mic,inventory,inputSha256:sha(bytes),unbound,sessions,
    collectionAuthorized:false,storedPairs:0,modelInput:false,publicationApproved:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const result=inspectWide(process.argv[2],readFileSync(process.argv[3]),new Date());
    console.log(JSON.stringify(result));
  }catch{console.error('INVALID_NORDIC_INPUT');process.exitCode=1;}
}

function compareLine(mic,date,line,row,present){
  let status=!line.symbol||!isValidIsin(line.isin)||line.status==='IDENTITY_REVIEW'?'IDENTITY_REVIEW':
      !line.segment?'SEGMENT_REVIEW':
      !present?'MISSING':!row?'DUPLICATE':row.mic!==line.market||row.segment!==line.segment?'SEGMENT_CONFLICT':
      classify(row,line,currencies[mic]);
    let closeCheck,openCheck;
    if(status==='PAIR_REQUIRES_PROOF'&&Object.hasOwn(row,'auction')){
      openCheck=compareAuction(row.auction,{...line,date,mic:line.market,currency:currencies[mic]},row.open);
    }
    if(status==='PAIR_REQUIRES_PROOF'&&Object.hasOwn(row,'gcf')){
      closeCheck=compareClose(row.gcf,{...line,date,mic:line.market,currency:currencies[mic]},row.close);
      if(closeCheck!=='CLOSE_MATCH_REQUIRES_PROOF')status=closeCheck;
    }
    if(status==='PAIR_REQUIRES_PROOF'&&openCheck&&openCheck!=='OPEN_MATCH_REQUIRES_PROOF')status=openCheck;
    return {...(openCheck?{openCheck}:{}),...(closeCheck?{closeCheck}:{}),market:mic,mic:line.market,reviewStatus:line.status,date,book:line.book,isin:line.isin,segment:line.segment,
      symbol:line.symbol,unit:currencies[mic],status};

}

// Extra dated order books are for comparison only. Never replace pinned books.
function attachAdditional(result,rows,reference){
  const {mic,inventory,inputSha256,sessions}=result;
  if(!Buffer.isBuffer(reference)||reference.length>16000000)throw Error('BOOK_REFERENCE');
  const file=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(reference));
  if(file.mic!==mic||file.inventory!==inventory||file.inputSha256!==inputSha256||
     !Array.isArray(file.lines)||!file.lines.length||sha(JSON.stringify(file.lines))!==file.linesSha256)
    throw Error('BOOK_REFERENCE');
  const pinned=orderBooks(mic).books;
  const dates=new Map(sessions.map(s=>[s.date,new Map()]));
  for(const line of file.lines){
    const books=dates.get(line.date);
    const segment=line.market===mic?['LARGE_CAP','MID_CAP','SMALL_CAP'].includes(line.segment):
      line.market===growth[mic]&&line.segment==='FIRST_NORTH';
    if(!books||!segment||line.currency!==currencies[mic]||!isValidIsin(line.isin)||
      typeof line.symbol!=='string'||!line.symbol.trim()||line.symbol.trim()!==line.symbol||
      typeof line.book!=='string'||!/^TX[0-9]{1,12}$/.test(line.book)||pinned.has(line.book)||books.has(line.book))
      throw Error('EXTRA_BOOK_SCOPE');
    books.set(line.book,{...line,status:'UNBOUND'});
  }
  const seen=new Map();
  for(const row of rows){
    if(!dates.get(row.date).has(row.book))continue;
    const key=row.date+'|'+row.book;
    seen.set(key,seen.has(key)?null:row);
  }
  for(const day of sessions){
    day.additional=Array.from(dates.get(day.date).values(),line=>{
      const key=day.date+'|'+line.book;
      return compareLine(mic,day.date,line,seen.get(key),seen.has(key));
    });
    day.referenceSha256=sha(reference);
  }
}
