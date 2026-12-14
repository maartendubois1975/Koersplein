import {datedListings} from './disclosure-timing.mjs';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {boundary} from './reference-identity.mjs';
import {parentMic} from '../history/market-definitions.mjs';

const read=async f=>JSON.parse(await readFile('research/admission/'+f+'.json'));
export function screen(p,w,rows,listing,event){
  const peers=rows.filter(r=>r.isin===p.reference.isin&&r.mic===p.reference.primaryMic&&r.symbol===p.reference.peer);
  if(peers.length!==1||!listing||listing.isin!==p.isin||listing.mic!==p.mic||listing.symbol!==p.symbol||
    !event||event.id!==w.id||!Number.isFinite(Date.parse(event.available_at))) throw Error('WINDOW_SCOPE');
  const blocked=[];
  for(const symbol of [p.reference.peer,...w.available]){
    const matches=rows.filter(r=>r.symbol===symbol&&parentMic(r.mic)===parentMic(p.mic));
    if(matches.length!==1||matches[0].lei===listing.lei) throw Error('WINDOW_IDENTITY');
    const r=matches[0];
    const reasons=[...new Set([w.before,w.after].map(d=>d?boundary(r,d):'NO_SESSION'))]
      .filter(x=>x!=='RETROSPECTIVE_MATCH');
    if(reasons.length) blocked.push({symbol,reasons});
  }
  const afterListing=Boolean(w.before&&w.before>=listing.start);
  const retrospectiveComplete=Boolean(afterListing&&w.complete&&!blocked.length);
  const placementKnown=Boolean(listing.publishedAt&&Date.parse(listing.publishedAt)<=Date.parse(event.available_at));
  return {id:w.id,afterListing,placementKnown,blocked,previouslyComplete:w.complete,retrospectiveComplete};
}
export async function build(){
  const {rows}=await read('2026-12-14/reference-identity');
  const {panels,events}=await read('2026-12-14/reference-coverage');
  const records=await datedListings();
  const results=panels.map(p=>{
    const listing=records.find(r=>r.isin===p.isin&&r.mic===p.mic);
    return {symbol:p.symbol,isin:p.isin,mic:p.mic,windows:p.windows.map(w=>
      screen(p,w,rows,listing,events.find(e=>e.id===w.id)))};
  });
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,results};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
