import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {evidence} from './athens-predecessors.mjs';
import {identity,boundary} from './reference-identity.mjs';
import {screen} from './identity-windows.mjs';
import {timeline} from './segment-year.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';

const read=async name=>JSON.parse(await readFile('research/admission/'+name+'.json'));
export function extend(r,d,observedAt){
  const start=d.valid_from_date?.slice(0,10),end=d.valid_to_date?.slice(0,10);
  if(!validSessionDate(start)||!validSessionDate(end)||start>end||start<r.start||
     d.valid_from_date!==d.published_from_date||d.valid_to_date!==d.published_to_date||
     new Date(Date.parse(end)+86400000).toISOString().slice(0,10)!==r.validFrom||r.validFrom!==r.publishedFrom)
    throw Error('VERSION_GAP');
  if(!r.strict||d.isin!==r.isin||d.lei!==r.lei||d.mic!==r.mic||d.rca_mic!==r.mic||
     d.gnr_cfi_code!==r.cfi||d.mrkt_issr_trdng_rqst_flag!=='Yes'||d.status!=='UNCH'||
     d.mrkt_trdng_start_date?.slice(0,10)!==r.start||d.mrkt_trdng_trmination_date||
     d.never_published_flag!=='0'||d.latest_received_flag!=='0'||!d.id||d.id===r.recordId||
     !(Date.parse(d.publication_date)<=Date.parse(observedAt))) throw Error('VERSION_IDENTITY');
  return {recordId:d.id,start,end,publication:d.publication_date};
}
export async function build(dir){
  const {post,rows}=await read('2026-12-14/reference-identity');
  const {events,panels}=await read('2026-12-14/reference-coverage');
  const {records}=await read('2026-12-13/placement-register');
  const versions=[];
  for(const r of rows.filter(x=>x.counts.EARLIER_VERSION_REQUIRED)){
    const sources=[];
    const raw=await evidence(dir,r.isin,r.sources[0].url,sources);
    if(sources[0].sha256!==r.sources[0].sha256) throw Error('VERSION_HASH');
    const payload=JSON.parse(raw);
    if(identity(r,payload,sources[0].observedAt).recordId!==r.recordId) throw Error('CURRENT_RECORD');
    const earlier=payload.response.docs.filter(x=>x.mic===r.mic&&x.latest_received_flag==='0');
    if(earlier.length>1) throw Error('VERSION_AMBIGUOUS');
    const prior=earlier.length?extend(r,earlier[0],sources[0].observedAt):null;
    const days=timeline([],r.mic,post.startdate,post.enddate).sessions.filter(x=>boundary(r,x.date)==='EARLIER_VERSION_REQUIRED');
    if(days.length!==r.counts.EARLIER_VERSION_REQUIRED) throw Error('VERSION_COUNT');
    const covered=days.filter(x=>prior&&x.date>=prior.start&&x.date<=prior.end);
    versions.push({symbol:r.symbol,isin:r.isin,mic:r.mic,lei:r.lei,sources,prior,current:r.recordId,
      covered:covered.length,remaining:days.length-covered.length});
  }
  // Only a contiguous interval with the same listing identity can extend the screen.
  const expanded=rows.map(r=>{
    const prior=versions.find(v=>v.isin===r.isin&&v.mic===r.mic)?.prior;
    return prior?{...r,validFrom:prior.start,publishedFrom:prior.start}:r;
  });
  const changes=[];
  for(const p of panels) for(const w of p.windows){
    const listing=records.find(x=>x.isin===p.isin&&x.mic===p.mic);
    const event=events.find(x=>x.id===w.id);
    const before=screen(p,w,rows,listing,event),after=screen(p,w,expanded,listing,event);
    if(before.blocked.length!==after.blocked.length) changes.push({symbol:p.symbol,before,after});
  }
  return {retrospectiveOnly:true,publicationApproved:false,modelInput:false,versions,changes};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
