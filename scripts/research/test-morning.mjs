import {check} from './morning.mjs'
import assert from 'node:assert/strict'
for(const code of ['ASML.AS','MC.PA','KBC.BR','PKO.WAR']){
 const now=new Date('2026-12-30T08:20:00Z'),timestamp=now/1000-1200
 const run=(patch={},ref=null,time=now)=>check(code,{code,timestamp,open:2,previousClose:1,...patch},ref,time)
 const r=run()
 assert.equal(r.previous,'2026-12-29')
 assert.equal(r.archiveEligible,false)
 assert.equal(run({timestamp:timestamp-1}),'STALE')
 assert.equal(run({timestamp:timestamp+1201}),'TIME_REVIEW')
 assert.equal(run({},null,new Date('2026-12-30T07:59Z')),'BEFORE_OPEN')
 assert.equal(run({},null,new Date('2026-12-27T08:20Z')),'CLOSED')
 const ref={code,mic:r.mic,date:r.previous,close:1}
 assert.equal(run({},ref).previousClose,'equal')
 assert.equal(run({},{...ref,date:'2026-12-28'}).previousClose,'unchecked')
 assert.equal(run({},{...ref,mic:'OTHER'}).previousClose,'unchecked')
 assert.equal(run({open:null},ref).openingPresent,false)
 assert.equal(run({previousClose:2},ref).previousClose,'different')
}
