import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {inspect} from './firds-listings.mjs';
import {evidence} from './athens-predecessors.mjs';
import {timeline} from './segment-year.mjs';
import {candidateReviewContext} from '../history/archive-candidate-session-reviews.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';

const base='https://registers.esma.europa.eu/solr/esma_registers_firds/select?q=';
const url=q=>base+encodeURIComponent(q)+'&wt=json&rows=200';
const day=s=>{
  if(!validSessionDate(s?.slice(0,10))||!s.endsWith('Z')||!Number.isFinite(Date.parse(s))) throw Error('INVALID_DATE');
  return s.slice(0,10);
};
export function identity(target,payload,observedAt){
  let strict=true;
  try{inspect(target,payload,observedAt);}
  catch(e){
    if(e.message!=='FIRDS_IDENTITY '+target.symbol) throw e;
    strict=false;
  }
  const d=payload.response.docs.find(x=>x.mic===target.mic&&x.latest_received_flag==='1'&&x.never_published_flag==='0');
  if(d.lei!==target.lei||d.rca_mic!==target.mic||d.mrkt_trdng_trmination_date||
    !['UNCH','MODF','NEWS'].includes(d.status)||!d.id) throw Error('IDENTITY_CONFLICT');
  const start=day(d.mrkt_trdng_start_date);
  const validFrom=day(d.valid_from_date),publishedFrom=day(d.published_from_date);
  if(start>day(observedAt)) throw Error('FUTURE_START');
  return {...target,start,validFrom,publishedFrom,recordId:d.id,publication:d.publication_date,
    cfi:d.gnr_cfi_code,issuerRequest:d.mrkt_issr_trdng_rqst_flag,strict,primaryVerified:false};
}
export function boundary(r,date){
  if(date<r.start) return 'BEFORE_ISIN';
  if(!r.strict) return 'IDENTITY_REVIEW';
  if(date<r.validFrom||date<r.publishedFrom) return 'EARLIER_VERSION_REQUIRED';
  return 'RETROSPECTIVE_MATCH';
}
export function predecessor(r,payload,observedAt){
  const {responseHeader:h,response:p}=payload;
  const q='lei:'+r.lei+' AND mic:'+r.mic;
  if(h.status!==0||h.partialResults||h.params.q!==q||p.start!==0||!p.numFoundExact||p.numFound!==p.docs.length||
     p.docs.some(d=>d.lei!==r.lei||d.mic!==r.mic||d.type_s!=='parent')) throw Error('VENUE_SCOPE');
  const docs=p.docs.filter(d=>d.latest_received_flag==='1'&&d.never_published_flag==='0'&&d.gnr_cfi_code===r.cfi);
  const old=docs.filter(d=>d.status==='TERM'&&d.isin!==r.isin);
  if(old.length!==1||!docs.some(d=>d.id===r.recordId&&d.isin===r.isin)||
     day(old[0].mrkt_trdng_trmination_date)>=r.start||Date.parse(old[0].publication_date)>Date.parse(observedAt))
    throw Error('PREDECESSOR_CONFLICT');
  const d=old[0];
  return {isin:d.isin,recordId:d.id,start:day(d.mrkt_trdng_start_date),end:day(d.mrkt_trdng_trmination_date),
    publication:d.publication_date,conversionVerified:false};
}
export async function build(dir){
  const {post,listings}=JSON.parse(await readFile('research/admission/2026-12-14/two-year-review.json'));
  const rows=[];
  for(const {symbol,isin,mic,market,currency,catalogSha256,prior,overlap} of listings){
    const ctx=await candidateReviewContext(market,post.enddate);
    const matches=ctx.catalog.shares.filter(s=>s.isin===isin&&s.primaryMic===mic&&s.symbol===symbol&&s.currency===currency);
    if(matches.length!==1||ctx.catalogSha256!==catalogSha256||!/^LEI:[A-Z0-9]{20}$/.test(matches[0].issuerId)) throw Error('CATALOG');
    const lei=matches[0].issuerId.slice(4),sources=[];
    const raw=await evidence(dir,isin,url('isin:'+isin),sources);
    const r=identity({symbol,isin,mic,lei,currency,catalogSha256},JSON.parse(raw),sources[0].observedAt);
    if(symbol==='KOG'){
      const other=await evidence(dir,symbol,url('lei:'+lei+' AND mic:'+mic),sources);
      r.predecessor=predecessor(r,JSON.parse(other),sources[1].observedAt);
    }
    const dates=timeline([],mic,post.startdate,post.enddate).sessions;
    if(dates.length!==prior.count+overlap.count) throw Error('INCOMPLETE_SERIES');
    const counts={};
    for(const {date} of dates){
      const key=boundary(r,date);
      counts[key]=(counts[key]??0)+1;
    }
    rows.push({...r,sources,counts});
  }
  return {post,retrospectiveOnly:true,modelInput:false,publicationApproved:false,rows};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
