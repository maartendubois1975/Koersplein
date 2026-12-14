import {datedListings} from './disclosure-timing.mjs';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build as peerWindows} from './peer-windows.mjs';
import {windows} from './first-year-windows.mjs';
import {panel} from './reference-coverage.mjs';
import {screen} from './identity-windows.mjs';
import {parentMic} from '../history/market-definitions.mjs';
import {baselineHash} from './athens-peer-review.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
export function localEvents(mic,events){
  const bank=parentMic(mic)==='XOSL'?'NB':'ECB';
  return events.filter(e=>e.bank===bank);
}
export function bothSides(w,exceptions){
  if(!w.before||!w.after) return false;
  return !exceptions.some(x=>x.date===w.before.date||x.date===w.after.date);
}
export async function build(){
  const {events:policy}=await read('2026-12-14/european-policy');
  const {events,pairs}=await peerWindows(policy);
  const source=await read('2026-12-14/two-year-review');
  const records=await datedListings();
  const {rows}=await read('2026-12-14/reference-identity');
  const {versions}=await read('2026-12-14/milan-versions');
  const identities=rows.map(r=>{
    const v=versions.find(x=>x.isin===r.isin&&x.mic===r.mic&&x.current===r.recordId&&x.lei===r.lei);
    return v?.prior?{...r,validFrom:v.prior.start,publishedFrom:v.prior.start}:r;
  });
  const targets=pairs.map(p=>{
    const listing=records.find(r=>r.isin===p.isin&&r.mic===p.mic);
    const relevant=localEvents(p.mic,policy);
    const observations=p.observations.filter(w=>relevant.some(e=>e.id===w.id)).map(w=>{
      const comparison=panel(p,w,source);
      const review=screen(p,comparison,identities,listing,relevant.find(e=>e.id===w.id));
      return {...w,comparison,review};
    });
    return {symbol:p.symbol,isin:p.isin,mic:p.mic,start:listing.start,reference:p.reference,observations};
  });
  const athens=await read('athens/secondary-history-2026-12-11');
  const peers=await read('athens/peer-review-2026-12-11');
  const market=await read('athens/market-context-2026-12-11');
  const dates=await read('2026-12-14/athens-reference-dates');
  if([peers,market,dates].some(x=>x.baselineHash!==baselineHash)) throw Error('ATHENS_POLICY_SCOPE');
  const secondary=athens.results.map(s=>{
    const p=peers.results.find(x=>x.symbol===s.symbol);
    const admission=dates.screens.find(x=>x.symbol===s.symbol);
    const relevant=localEvents(s.mic,policy);
    const observations=windows(s,events,true).rows.filter(w=>relevant.some(e=>e.id===w.id)).map(w=>{
      const event=relevant.find(e=>e.id===w.id);
      if(!(Date.parse(admission.admissionAvailableAt)<=Date.parse(event.available_at))) throw Error('ADMISSION_ORDER');
      const excluded=[...p.peers,...market.members].filter(x=>!bothSides(w,x.exceptions.filter(e=>e.peer!=='POSITIVE_VOLUME_INDICATION'))).map(x=>x.symbol);
      return {...w,excluded,secondaryConsistent:w.bothObserved&&!excluded.length};
    });
    return {symbol:s.symbol,isin:s.isin,mic:s.mic,start:s.date,peers:p.peers.map(x=>x.symbol),observations};
  });
  return {retrospectiveOnly:true,publicationApproved:false,modelInput:false,
    hypothesis:'Bij variabele schuld kan een renteverhoging de rentelasten verhogen. Toets de rentelasten ten opzichte van de gemiddelde schuld in het volgende kwartaal tegen sectorgenoten, rekening houdend met renteafdekking.',
    athensMarketReferences:market.members.map(x=>x.symbol),targets,secondary};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
