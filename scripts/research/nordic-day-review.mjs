import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {europeAdmissionPlan} from '../history/europe-admission.mjs';
import {closedWindow} from './europe-session-window.mjs';

const units={XSTO:'SEK',XCSE:'DKK',XHEL:'EUR',XICE:'ISK'};
const hash=b=>createHash('sha256').update(b).digest('hex');
const positive=v=>typeof v==='string' && /^\d+(?:\.\d+)?$/.test(v) && Number.isFinite(+v) && +v>0;

// Offline normalized input only. Never return prices or infer an official close from a sale.
export function classify(r,listing,unit) {
  if(r.isin!==listing.isin||r.symbol!==listing.symbol||r.currency!==unit) return 'IDENTITY_CONFLICT';
  if(r.kind==='NO_TRADE') return r.open==null&&r.close==null&&(r.volume==null||r.volume==='0')
    ?'NO_TRADE_REQUIRES_EVIDENCE':'CONFLICT';
  if(r.kind!=='OFFICIAL_DAY') return 'UNVERIFIED_BASIS';
  if(!positive(r.open)||!positive(r.close)) return 'INCOMPLETE_PAIR';
  if(typeof r.volume!=='string'||!/^\d+$/.test(r.volume)||!Number.isSafeInteger(+r.volume))
    return 'VOLUME_UNCONFIRMED';
  return +r.volume===0?'ZERO_REVIEW':'PAIR_REQUIRES_PROOF';
}

export async function inspect(mic,bytes,now=new Date()) {
  if(!Object.hasOwn(units,mic)) throw Error('MARKET');
  const route=europeAdmissionPlan.markets.find(m=>m.mic===mic);
  const raw=await readFile(route.bookReview.file);
  if(hash(raw)!==route.bookReview.sha256) throw Error('BOOK_REVIEW_CHANGED');
  const market=JSON.parse(raw).markets[mic];
  const books=new Map(market.listings.filter(x=>x.market===mic&&x.status==='BOUND').map(x=>[x.book,x]));
  if(books.size!==market.bound) throw Error('BOOK_SCOPE');
  const days=closedWindow(mic,now);
  const rows=JSON.parse(bytes);
  if(!Array.isArray(rows)) throw Error('ROWS');
  const seen=new Map();
  let unbound=0;
  for(const r of rows) {
    if(r.mic!==mic||!days.includes(r.date)) throw Error('SESSION_SCOPE');
    if(!books.has(r.book)) {unbound++;continue;}
    const key=r.date+'|'+r.book;
    seen.set(key,seen.has(key)?'DUPLICATE':classify(r,books.get(r.book),units[mic]));
  }
  const sessions=days.map(date=>{
    const counts={},review=[];
    for(const [book,{isin}] of books) {
      const state=seen.get(date+'|'+book)??'MISSING';
      counts[state]=(counts[state]??0)+1;
      review.push({book,isin,state});
    }
    return {date,counts,review};
  });
  return {mic,bound:books.size,unbound,sessions,inputSha256:hash(bytes),booksSha256:hash(raw),
    admitted:0,storedPairs:0,confirmedNoTrade:0,modelInput:false,publicationApproved:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await inspect(process.argv[2],await readFile(process.argv[3]))));
