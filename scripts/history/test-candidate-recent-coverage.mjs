import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import{join}from'node:path';import{createHash}from'node:crypto';
import{candidateRecentCoverage}from'./candidate-recent-coverage.mjs';
const now=new Date('2026-12-06T07:00:00Z'),hash=x=>createHash('sha256').update(x).digest('hex');
for(const [mic,p,total,applicable,gaps]of[['XMIL','research/milan/2026-11-26/approved-companies.json',5030,5032,2],['XOSL','research/oslo/2026-11-28/candidate-companies.json',3402,3402,0]]){
 const raw=await fs.readFile(p),catalog=JSON.parse(raw),catalogSha256=hash(raw),r=await candidateRecentCoverage({catalog,catalogSha256,now});
 assert.equal(r.targetSessions,14);assert.equal(r.archivedSessions,14);assert.equal(r.completeSessions,mic==='XOSL'?14:13);assert.equal(r.from,'2026-11-17');assert.equal(r.through,'2026-12-04');assert.equal(r.completePairs,total);assert.equal(r.applicablePairs,applicable);assert.equal(r.repairs.length,gaps);assert.equal(r.publicationApproved,false);
 assert.equal(r.completePairs+r.repairs.length,r.applicablePairs);assert(!/"(?:open|close|openingReference|closingReference|raw|ciphertext)"\s*:/.test(JSON.stringify(r)));
 if(mic==='XMIL'){assert(r.repairs.every(row=>row.date==='2026-11-19'));assert.equal(r.days.at(-1).notListed,1);}else assert.equal(r.days.find(d=>d.date==='2026-12-03').confirmedPricePairs,1);
 if(mic==='XOSL'){
  const updated=await candidateRecentCoverage({catalog,catalogSha256,now:new Date('2026-12-11T08:00:00Z')});
  const nhy=updated.volumeReviews.find(row=>row.date==='2026-12-10'&&row.symbol==='NHY');
  assert.equal(nhy?.reason,'VOLUME_EVIDENCE_REQUIRED');
  assert(!updated.repairs.some(row=>row.date===nhy.date&&row.isin===nhy.isin));
  assert(updated.repairs.every(row=>row.symbol!=='NORSE'));
  assert.equal(updated.repairs.length,0);
  assert.equal(updated.days.find(day=>day.date==='2026-12-04').notListed,0);
  assert.equal(updated.days.find(day=>day.date==='2026-12-08').notListed,1);
  assert.equal(updated.days.find(day=>day.date==='2026-12-09').notListed,2);
  assert.equal(updated.completePairs+updated.repairs.length,updated.applicablePairs);
 }
 const temporary=await fs.mkdtemp(join(os.tmpdir(),'kp-coverage-'));try{
  await fs.mkdir(join(temporary,'data'));await fs.copyFile('data/candidate-history-review-sources.json',join(temporary,'data/candidate-history-review-sources.json'));
  const file='research/admission/historical-backfill/2026-11-13--2026-12-02/'+mic+'.json';await fs.mkdir(join(temporary,'research/admission/historical-backfill/2026-11-13--2026-12-02'),{recursive:true});await fs.writeFile(join(temporary,file),(await fs.readFile(file,'utf8'))+' ');
  await assert.rejects(candidateRecentCoverage({catalog,catalogSha256,now,root:temporary}),/HISTORY_CHANGED/);
 }finally{await fs.rm(temporary,{recursive:true,force:true});}
 await assert.rejects(candidateRecentCoverage({catalog,catalogSha256:'0'.repeat(64),now}),/CATALOG_CHANGED/);
}
console.log('Rolling 14-session candidate coverage: exact historical/forward/supplement hashes, listing boundaries, price-only confirmations, distinct references, two Milan gaps and Oslo price-only corroboration and no public prices PASS');
