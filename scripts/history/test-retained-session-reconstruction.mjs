import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import {join,dirname} from 'node:path';import {createHash} from 'node:crypto';
import {planRetainedSessions,applyRetainedSessions} from './reconstruct-retained-sessions.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
const read=async f=>JSON.parse(await fs.readFile(f));
const review=await read('research/admission/2026-12-05/dublin-lisbon-price-basis-confirmation.json');
const dataDir=await fs.mkdtemp(join(os.tmpdir(),'kp-reconstructed-test-'));
const now=new Date('2026-12-05T12:00:00Z');
const hash=x=>createHash('sha256').update(x).digest('hex');
// The signed-off review binds exact file bytes. Daily append jobs change the
// live copies, so replay the review against its original Git snapshot.
const reviewedCommit='c7e15b106befac2a802e72a56351c2cd526da4d3';
try{
 if(spawnSync('git',['cat-file','-e',reviewedCommit+'^{commit}']).status!==0){
  execFileSync('git',['fetch','--depth=1','https://github.com/maartendubois1975/Koersplein.git',reviewedCommit],{stdio:'inherit'});
 }
 const originals=new Map();
 for(const row of review.results){
  const file=join(dataDir,'history',row.storageKey+'.json');
  const raw=execFileSync('git',['show',reviewedCommit+':'+row.file]);
  await fs.mkdir(dirname(file),{recursive:true});
  await fs.writeFile(file,raw);
  originals.set(file,hash(raw));
 }
 for(const mic of ['XDUB','XLIS']){
  const file='daily-session-'+mic+'.json';
  await fs.writeFile(join(dataDir,file),execFileSync('git',['show',reviewedCommit+':data/'+file]));
 }
 const pointers=await Promise.all(['XDUB','XLIS'].map(m=>fs.readFile(join(dataDir,'daily-session-'+m+'.json'),'utf8')));
 const options={dataDir,now};const plan=await planRetainedSessions(review,options);
 assert.equal(plan.sessions.length,4);assert.equal(plan.sessions.reduce((n,s)=>n+s.snapshot.counts.TRADED,0),83);
 assert(plan.sessions.every(s=>s.snapshot.counts.SESSION_UNVERIFIED>0));
 const bad=structuredClone(review);bad.results[0].request.adjusted='Y';await assert.rejects(()=>planRetainedSessions(bad,options),/SOURCE_PROOF_INVALID/);
 const wrong=structuredClone(review);wrong.results[0].matches[0].officialBar.open+=1;await assert.rejects(()=>planRetainedSessions(wrong,options),/spreken elkaar tegen/);
 const currency=structuredClone(review);currency.results[0].currency='USD';await assert.rejects(()=>planRetainedSessions(currency,options),/SOURCE_PROOF_INVALID/);
 const duplicated=structuredClone(review);duplicated.results.push(duplicated.results[0]);await assert.rejects(()=>planRetainedSessions(duplicated,options),/DUPLICATE/);
 const tampered={...plan,sessions:[]};await assert.rejects(()=>applyRetainedSessions(tampered,review,options),/PLAN_CHANGED/);
 const result=await applyRetainedSessions(plan,review,options);assert.equal(result.status,'RECONSTRUCTED');assert.deepEqual(result.errors,[]);assert.deepEqual(result.conflicts,[]);
 assert.equal(result.restoredTradeObservations,83);assert(result.markets.every(m=>m.historyDocuments===0));
 for(const [file,original] of originals)assert.equal(hash(await fs.readFile(file)),original,'Historical series must be byte-identical');
 for(const [index,mic] of ['XDUB','XLIS'].entries())assert.equal(await fs.readFile(join(dataDir,'daily-session-'+mic+'.json'),'utf8'),pointers[index],'Friday pointer must not roll back');
 assert.equal((await applyRetainedSessions(plan,review,options)).status,'ALREADY_PRESERVED');
 const target=join(dataDir,plan.sessions[0].file),doc=await read(target);doc.results.find(r=>r.status==='TRADED').bar.volume++;
 await fs.writeFile(target,JSON.stringify(doc));await assert.rejects(()=>planRetainedSessions(review,options),/EXISTING_SESSION_CONFLICT/);
 const file=[...originals.keys()][0];await fs.appendFile(file,' ');await assert.rejects(()=>planRetainedSessions(review,options),/HISTORY_CHANGED/);
}finally{await fs.rm(dataDir,{recursive:true,force:true});}
console.log('83 real retained observations: unadjusted comparison, four immutable session reconstructions, exact identities, rejected mutations, unchanged history/pointers and idempotence PASS');
