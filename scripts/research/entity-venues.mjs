// Preserve separate trading lines. An IPO venue is only a lead for primary review.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {reviewXetraReference} from '../history/xetra-reference.mjs';

export function reconcile(groups,shares,candidates){
  const byIsin=Object.groupBy(shares,s=>s.isin);
  const issuers=Object.groupBy(candidates,s=>s.isin);
  const rows=[];
  for(const {lei,listings} of groups) for(const l of listings){
    if(l.task!=='CHECK_VENUE') continue;
    const lines=byIsin[l.isin]??[];
    if(l.market!=='XETR'&&!lines.length) continue;
    const local=l.market==='XETR'&&l.mic==='XETR';
    const matches=local?lines.filter(s=>s.symbol===l.symbol):[];
    const line=matches.length===1?matches[0]:null;
    const records=issuers[l.isin]??[];
    const issuer=records.length===1?records[0]:null;
    let next;
    if(!local) next='CROSS_LISTING_ONLY';
    else if(!lines.length) next='NO_REFERENCE';
    else if(!matches.length) next='SYMBOL_REVIEW';
    else if(!line) next='AMBIGUOUS';
    else if(line.disposition==='INACTIVE') next='INACTIVE';
    else if(records.length&&(!issuer||issuer.issuerId!=='LEI:'+lei||
      issuer.symbol!==l.symbol||issuer.currency!==line.currency)) next='ISSUER_RECORD_REVIEW';
    else if(line.disposition==='FRANKFURT_IPO_REVIEW'&&issuer) next='CHECK_ACTIVITY_AND_PRIMARY';
    else next='CHECK_PRIMARY';
    rows.push({lei,market:l.market,mic:l.mic,isin:l.isin,symbol:l.symbol,next,
      xetra:lines.map(({symbol,instrumentId,currency,segment,ipoVenueMic,disposition})=>
        ({symbol,instrumentId,currency,segment,ipoVenueMic,disposition})),
      issuerSegment:next==='CHECK_ACTIVITY_AND_PRIMARY'?issuer.segment:null,
      primaryVerified:false,admitted:false,storedPairs:0});
  }
  return rows;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const groups=read(process.argv[2]);
  const root='research/europe/2026-12-05/';
  const proof=read(root+'xetra-reference-review.json');
  const ref=reviewXetraReference(gunzipSync(readFileSync(root+'t7-xetr-reference.csv.gz')),proof);
  const work=read('research/admission/2026-12-16/entity-worklist.json');
  if(digest(groups)!==work.detailsSha256||ref.sourceSha256!==proof.sourceSha256||
     ref.sourceDate!=='2026-12-07'||ref.observedOn!=='2026-12-05') throw Error('SOURCE_CHANGED');
  const candidates=read('research/admission/frankfurt/candidate-companies.json');
  const rows=reconcile(groups,ref.shares,candidates.shares);
  const markets={};
  for(const {market,next} of rows){
    const counts=markets[market]??={};
    counts[next]=(counts[next]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?rows:{
    scope:'DATED_REFERENCE_ONLY',publicationApproved:false,storedPairs:0,
    observedOn:ref.observedOn,sourceDate:ref.sourceDate,sourceSha256:ref.sourceSha256,
    issuerDate:candidates.referenceDate,issuerDigest:digest(candidates),
    tasksDigest:work.detailsSha256,markets,detailsSha256:digest(rows)
  },null,2));
}
