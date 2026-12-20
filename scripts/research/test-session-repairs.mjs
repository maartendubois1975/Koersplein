import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {repairQueue,replayRepairs,followUp} from './session-repairs.mjs';
import {digest} from './verify-session-history.mjs';

const result=await replayRepairs(new Date('2026-12-20T03:00Z'));
assert.deepEqual(result.summary,JSON.parse(readFileSync('research/admission/2026-12-20/session-repairs.json')));
assert.equal(result.details.length,30);
assert.ok(result.details.some(x=>x.market==='XPAR'&&x.listing.startsWith('ALXP:')));
for(const row of result.details){
  assert.deepEqual(Object.keys(row),['market','listing','date','status','source','action']);
  assert.ok(['MISSING','ZERO_VOLUME_REVIEW'].includes(row.status));
}
assert.equal(followUp('NO_TRADES'),null);
assert.notEqual(followUp('MISSING'),followUp('UNCONFIRMED_VOLUME'));
assert.notEqual(followUp('ZERO_VOLUME_REVIEW'),followUp('UNCONFIRMED_VOLUME'));
assert.throws(()=>followUp('UNKNOWN'),/UNKNOWN_SESSION_STATUS/);
const wrap=details=>({details,summary:{detailsSha256:digest(details),markets:{
  XPAR:{operationalRegister:true,sessions:[{session:'2026-12-17'}]}}}});
const line=result.details.find(x=>x.market==='XPAR'&&x.date==='2026-12-17');
await assert.rejects(repairQueue(wrap([line,line]),wrap([]),{}),/REPAIR_SCOPE/);
await assert.rejects(repairQueue(wrap([{...line,listing:'XAMS:NL0000000000'}]),wrap([]),{}),/REPAIR_LISTING/);
await assert.rejects(repairQueue({...wrap([]),details:[line]},wrap([]),{}),/REPAIR_DIGEST/);
