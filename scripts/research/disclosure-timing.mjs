import {readFile} from 'node:fs/promises';
const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
export function reconcile(records,docs,releases){
  return records.map(r=>{
    const same=x=>x.symbol===r.symbol&&x.isin===r.isin&&x.mic===r.mic;
    const matches=releases.filter(x=>x.type==='PLACEMENT'&&same(x));
    if(!matches.length) return r;
    const [proof]=matches;
    const doc=docs.find(same);
    if(matches.length!==1||!doc||doc.source.url!==r.documentUrl||
       proof.sources[1]?.sha256!==doc.source.sha256||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(proof.publishedAt)||
       !(Date.parse(proof.publishedAt)>=Date.parse(r.documentDate))||
       !proof.sources.every(s=>Date.parse(s.observedAt)>=Date.parse(proof.publishedAt))||
       (r.publishedAt&&r.publishedAt!==proof.publishedAt)) throw Error('DISCLOSURE_CONFLICT');
    return {...r,publishedAt:proof.publishedAt};
  });
}
export async function datedListings(){
  const {records}=await read('2026-12-13/placement-register');
  const {results:docs}=await read('2026-12-13/placement-documents');
  const {results}=await read('2026-12-14/issuer-releases');
  if(results.some(s=>!records.some(r=>r.isin===s.isin&&r.mic===s.mic&&r.symbol===s.symbol))) throw Error('DISCLOSURE_IDENTITY');
  return reconcile(records,docs,results);
}
export function balanceStatus(r,event){
  if(!r.publishedAt) return 'PUBLICATION_UNPROVEN';
  return Date.parse(r.publishedAt)<=Date.parse(event.available_at)&&r.asOf<=event.available_at.slice(0,10)?
    'AVAILABLE':'NOT_YET_AVAILABLE';
}
