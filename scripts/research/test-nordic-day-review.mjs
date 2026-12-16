import assert from 'node:assert/strict';
import {inspect} from './nordic-day-review.mjs';
const now=new Date('2026-12-16T05:30Z');
const row={mic:'XSTO',date:'2026-12-15',book:'TX209114',isin:'SE0011337708',symbol:'AAK',
  currency:'SEK',kind:'OFFICIAL_DAY',open:'12.345',close:'12.678',volume:'3'};
const run=(rows,mic='XSTO')=>inspect(mic,Buffer.from(JSON.stringify(rows)),now);
for(const [mic,n] of Object.entries({XSTO:275,XCSE:76,XHEL:119,XICE:0})) {
  const result=await run([],mic);
  assert.equal(result.bound,n);
  assert.deepEqual(result.sessions.map(s=>s.date),['2026-12-14','2026-12-15']);
  for(const s of result.sessions) assert.equal(s.counts.MISSING??0,n);
}
for(const [patch,state] of [[{},'PAIR_REQUIRES_PROOF'],[{volume:null},'VOLUME_UNCONFIRMED'],
  [{volume:'0'},'ZERO_REVIEW'],[{currency:'EUR'},'IDENTITY_CONFLICT'],[{close:null},'INCOMPLETE_PAIR'],
  [{kind:'LAST_SALE'},'UNVERIFIED_BASIS'],[{kind:'NO_TRADE'},'CONFLICT'],
  [{kind:'NO_TRADE',open:null,close:null,volume:'0'},'NO_TRADE_REQUIRES_EVIDENCE']]) {
  const result=await run([{...row,...patch}]);
  assert.equal(result.sessions[1].counts[state],1);
  assert.equal(result.storedPairs,0);
  assert.ok(!JSON.stringify(result).includes(row.open));
}
assert.equal((await run([row,row])).sessions[1].counts.DUPLICATE,1);
assert.equal((await run([{...row,book:'TX0'}])).unbound,1);
await assert.rejects(run([{...row,date:'2026-12-16'}]),/SESSION_SCOPE/);
await assert.rejects(run([row],'XCSE'),/SESSION_SCOPE/);
