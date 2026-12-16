// Reconcile the private pre-refresh list with independently persisted sessions.
// Never infer price equality from the presence of trades.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest,replay,summary} from './verify-session-history.mjs';

const read=file=>JSON.parse(readFileSync(file));
const key=r=>r.market+'/'+r.listing;

export function candidateFlags(rows,input,day){
  const review=input.review;
  if(input.scope!=='CANDIDATE_DAILY_REVIEW'||input.companies!==rows.length||
    input.session!==day||review.session!==day||input.market!==review.market||
    review.publicationApproved!==false||rows.some(r=>r.market!==input.market||r.selection==='REGISTER'))
    throw Error('CANDIDATE_SCOPE');
  const flags=new Map();
  if(review.status==='BLOCKED'){
    if(review.reason!=='CANDIDATE_QUOTE_IDENTITY_MISMATCH') throw Error('UNKNOWN_BLOCK');
    return new Map(rows.map(r=>[key(r),'BATCH_IDENTITY_BLOCK']));
  }
  if(review.status!=='REVIEWED'||rows.some(r=>!r.tapeHash||r.tapeHash!==review.provenance.tapeCsvSha256)||
    review.counts.NO_TRADES!==review.noTradeListings.length||
    review.counts.SESSION_UNVERIFIED!==review.unresolved.length||
    review.counts.TRADED+review.noTradeListings.length+review.unresolved.length!==rows.length)
    throw Error('CANDIDATE_EVIDENCE');
  for(const [list,state] of [[review.noTradeListings,'CANDIDATE_NO_TRADES'],[review.unresolved,'CANDIDATE_REVIEW']]){
    for(const entry of list){
      const row=rows.find(r=>r.listing===entry.mic+':'+entry.isin&&r.symbol===entry.symbol);
      if(!row||flags.has(key(row))) throw Error('CANDIDATE_LISTING');
      flags.set(key(row),state);
    }
  }
  return flags;
}

export function compareRefresh(before,history,reviews,day){
  const byListing=new Map(history.map(r=>[key(r),r]));
  if(byListing.size!==history.length||new Set(before.map(key)).size!==before.length||
    before.some(r=>r.session!==day)) throw Error('SESSION_SCOPE');
  const result=[];
  for(const [market,list] of Object.entries(Object.groupBy(before,r=>r.market))){
    const flags=reviews[market]?candidateFlags(list,reviews[market],day):null;
    for(const row of list){
      const h=byListing.get(key(row));
      if(flags){
        if(h) throw Error('CANDIDATE_IN_ARCHIVE');
        result.push({...row,review:flags.get(key(row))??'CANDIDATE_ONLY',newPairs:0});
        continue;
      }
      if(!h||row.selection!=='REGISTER'||h.symbol!==row.symbol||row.official!=='MISSING'||
        !row.missing.includes(day)) throw Error('ARCHIVE_SCOPE');
      byListing.delete(key(row));
      const newPairs=Number(h.latest==='VERIFIED');
      if(newPairs&&(h.last!==day||row.observedCurrency&&row.observedCurrency!==h.archiveCurrency))
        throw Error('ARCHIVE_CONFLICT');
      result.push({market,listing:row.listing,symbol:h.symbol,name:h.name,session:day,
        diagnostic:row.diagnostic,tapeHash:row.tapeHash,source:row.source,
        review:h.latest,newPairs,first:h.first,last:h.last,verified:h.verified,repairs:h.repairs,
        archiveCurrency:h.archiveCurrency});
    }
  }
  if(byListing.size) throw Error('INCOMPLETE_ARCHIVE');
  return result;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [day,file]=process.argv.slice(2);
  const before=read(file);
  if(!/^\d{4}-\d\d-\d\d$/.test(day)||digest(before)!==read('research/admission/'+day+'/listing-reconciliation.json').rowsSha256)
    throw Error('BASELINE_CHANGED');
  const history=await replay(day);
  const reviews=Object.fromEntries(['XMIL','XOSL'].map(m=>[m,read('research/admission/daily/'+day+'/'+m+'.json')]));
  const rows=compareRefresh(before,history,reviews,day);
  const counts={};
  for(const r of rows){
    const c=counts[r.market]??={newPairs:0,states:{}};
    c.newPairs+=r.newPairs;
    c.states[r.review]=(c.states[r.review]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?rows:{
    day,archive:summary(history),counts,rowsSha256:digest(rows),writes:0
  },null,2));
}
