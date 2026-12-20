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
  const {books,inventory}=orderBooks(mic);
  const days=closedWindow(mic,now),rows=JSON.parse(bytes);
  if(!Array.isArray(rows)) throw Error('ROWS');
  const seen=new Map(),supplied=new Set();
  let unbound=0;
  for(const r of rows){
    if(![mic,growth[mic]].includes(r?.mic)||!days.includes(r.date)) throw Error('SESSION_SCOPE');
    supplied.add(r.date);
    if(!books.has(r.book)){unbound++;continue;}
    const id=r.date+'|'+r.book;
    seen.set(id,seen.has(id)?null:r);
  }
  const sessions=days.map(date=>({date,supplied:supplied.has(date),review:Array.from(books.values(),line=>{
    const id=date+'|'+line.book,row=seen.get(id);
    const status=!line.symbol||!isValidIsin(line.isin)||line.status==='IDENTITY_REVIEW'?'IDENTITY_REVIEW':
      !line.segment?'SEGMENT_REVIEW':
      !seen.has(id)?'MISSING':!row?'DUPLICATE':row.mic!==line.market||row.segment!==line.segment?'SEGMENT_CONFLICT':
      classify(row,line,currencies[mic]);
    return {market:mic,mic:line.market,reviewStatus:line.status,date,book:line.book,isin:line.isin,segment:line.segment,
      symbol:line.symbol,unit:currencies[mic],status};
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
