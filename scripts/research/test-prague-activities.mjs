import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activityReview} from './prague-activities.mjs';

const {summary,details}=activityReview();
assert.deepEqual(summary,JSON.parse(readFileSync('research/admission/2026-12-20/prague-activity-review.json')));
assert.equal(summary.observations,18);
assert.equal(activityReview([]).summary.remaining,30);
for(const row of details){
  assert.equal(row.admitted,false);
  assert.ok(row.pending.length);
  assert.ok(row.sessions.every(s=>!s.activityKnownAtSession&&s.storedPairs===0));
}
const proofs=details.filter(x=>x.proof).map(x=>x.proof);
assert.deepEqual(activityReview(proofs.toReversed()).summary,summary);
assert.throws(()=>activityReview([...proofs,proofs[0]]),/XPRA_ACTIVITY_EVIDENCE/);
for(const patch of [{xetra:'OTHER'},{isin:proofs[1].isin},{activity:'OTHER'},
  {observed:'2026-12-17'},{sha256:'0'.repeat(64)},{url:'https://example.org'}])
  assert.throws(()=>activityReview([{...proofs[0],...patch}]),/XPRA_ACTIVITY_EVIDENCE/);
