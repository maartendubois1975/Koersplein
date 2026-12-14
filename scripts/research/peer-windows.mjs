import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {windows} from './first-year-windows.mjs';
import {timeline} from './segment-year.mjs';

const read=async path=>JSON.parse(await readFile('research/admission/'+path+'.json'));
const same=(a,b)=>a.isin===b.isin&&a.mic===b.mic;
const positive='POSITIVE_IN_RANGE';
export function side(session,peer){
  if(!session) return null;
  const {date,status}=session;
  const review=peer.review.find(r=>r.date===date);
  const reference=peer.overlap?.differences.some(x=>x.date===date)?'SOURCE_CONFLICT':
    review?.laterNotice?'LATER_NOTICE':review?'REVIEW':
    peer.closed.includes(date)?'CLOSED':peer.exceptions.find(x=>x.date===date)?.status??positive;
  return {date,status,reference,paired:status===positive&&reference===positive};
}
export async function build(extraEvents=[]){
  const {comparisons}=await read('2026-12-13/placement-context');
  const {listings,post}=await read('2026-12-13/annual-exceptions');
  const {events,output}=await read('2026-12-13/segment-year');
  events.push(...extraEvents);
  const {rows}=await read('2026-12-13/placement-history');
  const {results}=await read('2026-12-12/euronext-session-review');
  const pairs=comparisons.map(({symbol,isin,mic,reference,hypothesis})=>{
    const item={symbol,isin,mic};
    const peer=listings.find(x=>x.isin===reference.isin&&x.mic===reference.primaryMic);
    if(!peer||peer.symbol!==reference.peer) throw Error('PEER_MISMATCH');
    const segment=output.find(x=>same(x,item)&&x.withinYear);
    let sessions;
    if(segment){
      const {confirmed}=rows.find(x=>same(x,item));
      const start=segment.start;
      sessions=timeline([],mic,start,post.enddate).sessions.map(({date})=>({
        date,status:confirmed[date]?'CONFIRMED_NO_TRADE':segment.exceptions.find(x=>x.date===date)?.status??positive
      }));
      if(sessions.filter(x=>x.status===positive).length!==segment.coverage.positiveInRange) throw Error('SEGMENT_COUNT');
    }else{
      sessions=results.find(x=>same(x,item)).sessions.map(({date,archiveStatus,observation})=>({
        date,status:observation!==positive?observation:['VERIFIED_BAR','DAILY_TRADE'].includes(archiveStatus)?positive:archiveStatus
      }));
    }
    const observations=windows({...item,sessions},events,false).rows.map(w=>{
      const before=side(w.before,peer),after=side(w.after,peer);
      return {id:w.id,before,after,overlapping:w.overlapping,
        pairedBoth:Boolean(before?.paired&&after?.paired)};
    });
    return {...item,reference,hypothesis,observations};
  });
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,events,pairs};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
