import {datedListings,balanceStatus} from './disclosure-timing.mjs';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build as pairs} from './peer-windows.mjs';
import {panel} from './reference-coverage.mjs';
import {screen} from './identity-windows.mjs';
const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
const same=(x,r)=>x.isin===r.isin&&x.mic===r.mic&&x.symbol===r.symbol;
const channels={EURIBOR:'ECB',NIBOR:'NB',SOFR:'FED'};
export function classify(r,event,w,review){
  if(!r.index||channels[r.index]!==r.bank||event.bank!==r.bank) throw Error('CHANNEL_MISMATCH');
  const day=event.available_at.slice(0,10);
  if(!(Date.parse(event.available_at)>0)||day<r.start||day<r.documentDate||
    (w.before&&(w.before.date<r.start||w.before.date>=day))||(w.after&&w.after.date<=day)) throw Error('EVENT_SCOPE');
  const blockers=[];
  if(!r.publishedAt||!(Date.parse(r.publishedAt)<=Date.parse(event.available_at))) blockers.push('PUBLICATION_UNPROVEN');
  if(r.scope==='HISTORICAL_TERMS_RECHECK'||(r.maturity&&day>=r.maturity)) blockers.push('RECHECK_TERMS');
  if(!w.before||!w.after) blockers.push('SESSION_MISSING');
  else if(!w.pairedBoth) blockers.push('PAIR_INCOMPLETE');
  if(w.overlapping.length) blockers.push('OVERLAP');
  if(!review.retrospectiveComplete) blockers.push('REFERENCE_SCREEN');
  return {id:event.id,bank:r.bank,availableAt:event.available_at,sourceUrl:event.sourceUrl,sha256:event.sourceSha256,
    before:w.before,after:w.after,overlapping:w.overlapping,referenceScreen:review.retrospectiveComplete,
    blockers,benchmarkMoveVerified:false};
}
export async function build(){
  const {rows}=await read('2026-12-14/financing-evidence');
  const {events:policy}=await read('2026-12-14/european-policy');
  const {events,pairs:comparisons}=await pairs(policy);
  const fed=events.find(x=>x.id==='fed-fomc-2026-12-09');
  if(!fed?.sourceUrl.startsWith('https://www.federalreserve.gov/')) throw Error('FED_SOURCE');
  const decisions=[...policy,{...fed,bank:'FED'}];
  const source=await read('2026-12-14/two-year-review');
  const {rows:identities}=await read('2026-12-14/reference-identity');
  const {versions}=await read('2026-12-14/milan-versions');
  const expanded=identities.map(r=>{
    const v=versions.find(x=>same(x,r)&&x.current===r.recordId&&x.lei===r.lei);
    return v?.prior?{...r,validFrom:v.prior.start,publishedFrom:v.prior.start}:r;
  });
  const records=await datedListings();
  const {results:disclosures}=await read('2026-12-14/issuer-releases');
  const results=rows.map(r=>{
    const listing=records.find(x=>same(x,r));
    const p=comparisons.find(x=>same(x,r));
    if(listing?.documentUrl!==r.source.url||listing.start!==r.start||p.reference.isin!==r.reference.isin||
       p.reference.primaryMic!==r.reference.primaryMic) throw Error('FINANCING_LINK');
    const observations=[];
    for(const event of decisions.filter(e=>e.bank===r.bank)){
      const w=p.observations.find(x=>x.id===event.id);
      if(!w){
        const day=event.available_at.slice(0,10);
        if(day>=r.start&&day<=source.post.enddate) throw Error('WINDOW_MISSING');
        continue;
      }
      const review=screen(p,panel(p,w,source),expanded,listing,event);
      const balance=disclosures.find(x=>same(x,r)&&x.type!=="PLACEMENT");
      const checked=classify({...r,publishedAt:listing.publishedAt},event,w,review);
      observations.push({...checked,placementKnown:review.placementKnown,
        balanceStatus:balance?balanceStatus(balance,event):"NO_FOLLOWUP"});
    }
    return {symbol:r.symbol,isin:r.isin,mic:r.mic,index:r.index,peer:p.reference.peer,
      status:!r.index?'NO_VERIFIED_INDEX':observations.length?'RETROSPECTIVE_ONLY':'NO_DECISION_IN_PERIOD',observations};
  });
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,results};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
