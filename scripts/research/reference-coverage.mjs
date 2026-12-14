import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {parentMic} from '../history/market-definitions.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

const read=async file=>JSON.parse(await readFile('research/admission/'+file+'.json'));
export function assess(listing,date,post){
  if(!date||date<post.startdate||date>post.enddate) return 'OUTSIDE';
  if(!sessionCalendar(listing.mic,date).open) return 'CLOSED';
  const coverage=date<'2026-01-01'?listing.prior:listing.overlap;
  if(coverage.missing.includes(date)) return 'MISSING';
  const review=listing.review.find(x=>x.date===date);
  if(review?.laterNotice) return 'LATER_NOTICE';
  if(review) return review.status;
  return listing.exceptions.find(x=>x.date===date)?.status??'POSITIVE_IN_RANGE';
}
export function panel(pair,w,source){
  const market=parentMic(pair.mic);
  const universe=source.listings.filter(x=>x.market===market&&x.isin!==pair.isin&&x.isin!==pair.reference.isin);
  if(!universe.length||new Set(universe.map(x=>x.isin)).size!==universe.length) throw Error('REFERENCE_SCOPE');
  const available=[],excluded=[];
  for(const x of universe){
    const before=assess(x,w.before?.date,source.post),after=assess(x,w.after?.date,source.post);
    if(before==='POSITIVE_IN_RANGE'&&after==='POSITIVE_IN_RANGE') available.push(x.symbol);
    else excluded.push({symbol:x.symbol,before,after});
  }
  return {id:w.id,before:w.before?.date??null,after:w.after?.date??null,available,excluded,
    pairedBoth:w.pairedBoth,overlapping:w.overlapping,
    complete:Boolean(w.pairedBoth&&!w.overlapping.length&&!excluded.length)};
}
export async function build(){
  const source=await read('2026-12-14/two-year-review');
  const {events,pairs}=await read('2026-12-13/peer-windows');
  const panels=pairs.map(pair=>{
    const {symbol,isin,mic,reference,hypothesis}=pair;
    if(!source.listings.some(x=>x.isin===reference.isin&&x.mic===reference.primaryMic&&
        x.market===parentMic(mic)&&x.symbol===reference.peer)) throw Error('REFERENCE_IDENTITY');
    const windows=pair.observations.map(w=>{
      const e=events.find(x=>x.id===w.id);
      const zone=sessionCalendar(mic,source.post.enddate).timezone;
      const day=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date(e.available_at));
      if((w.before&&w.before.date>=day)||(w.after&&w.after.date<=day)) throw Error('EVENT_ORDER');
      return panel(pair,w,source);
    });
    return {symbol,isin,mic,reference,hypothesis,windows};
  });
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,events,panels};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
