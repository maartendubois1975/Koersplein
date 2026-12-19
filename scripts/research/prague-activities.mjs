import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {bindInstruments} from './prague-instruments.mjs';
import {digest} from './verify-session-history.mjs';

const read=name=>JSON.parse(readFileSync('research/admission/2026-12-19/prague-'+name+'.json'));
const window=read('window');
const {rows}=bindInstruments(read('instruments'),window);
if(digest(rows)!==read('bindings').rowsDigest) throw Error('XPRA_INSTRUMENT_DRIFT');
const reviewed=['2026-12-19','2026-12-20'].flatMap(date=>{
  const batch=JSON.parse(readFileSync('research/admission/'+date+'/prague-activities.json'));
  if(batch.some(item=>item.observed!==date)) throw Error('XPRA_BATCH_DATE');
  return batch;
});

export function activityReview(evidence=reviewed){
  const seen=new Map(), hashes=new Set();
  for(const item of evidence){
    const identity=rows.find(r=>r.isin===item.isin);
    const original=reviewed.find(r=>r.isin===item.isin);
    if(!identity||!original||item.xetra!==identity.xetra||seen.has(item.isin)||
      hashes.has(item.sha256)||!/^https:\/\//.test(item.url)||!/^[a-f0-9]{64}$/.test(item.sha256)||
      !item.activity?.trim()||digest(item)!==digest(original))
      throw Error('XPRA_ACTIVITY_EVIDENCE');
    seen.set(item.isin,item);
    hashes.add(item.sha256);
  }
  const details=rows.map(row=>{
    const page=seen.get(row.isin);
    const sessions=window.sources.map(({session},i)=>({
      session,comparison:row.sessions[i],activityKnownAtSession:!!page&&page.observed<session,
      storedPairs:0
    }));
    return {...row,activity:page?.activity??'UNVERIFIED',proof:page??null,sessions,
      pending:[...row.review,...(page?[]:['VERIFY_ACTIVITY'])]};
  });
  const covered=details.filter(r=>r.proof);
  const summary={scope:'RESEARCH_ONLY',admitted:0,storedPairs:0,modelInput:false,
    publicationApproved:false,observations:covered.length,remaining:details.length-covered.length,
    sessions:window.sources.map(({session},i)=>({session,
      matchesWithLaterActivityEvidence:covered.filter(r=>r.sessions[i].comparison==='MATCH_PENDING_ADMISSION').length,
      zeroVolumeWithLaterActivityEvidence:covered.filter(r=>r.sessions[i].comparison==='ZERO_VOLUME_REVIEW').length})),
    detailsSha256:digest(details)};
  return {summary,details};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const report=activityReview();
  console.log(JSON.stringify(process.argv.includes('--details')?report.details:report.summary,null,2));
}
