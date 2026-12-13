import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { reconcile, stages } from './attica-capital.mjs';

const dir='research/admission/2026-12-13/';
const {rows}=JSON.parse(await readFile(dir+'bank-actions.json'));
const bytes=await readFile(dir+'attica-capital.json');
assert.equal(createHash('sha256').update(bytes).digest('hex'),'6c74d595a9e778a5374ef743e174a2e1e4288719364ea2f5dae18a451821eb70');
const report=JSON.parse(bytes);
assert.deepEqual(reconcile(rows),report.transitions);
assert.deepEqual(report.transitions.map(r=>r.oldSharesPerNew),['14.1799999741806','60','150','100']);
assert(report.transitions.every(r=>!r.spliceAllowed && !r.ipoEligible && !r.availableAt));
assert.equal(report.transitions.filter(r=>r.lastTradingDate===null).length,2);
assert.equal(report.transitions.flatMap(r=>r.movements).length,7);
for(const mutate of [
  s=>s[2].changes[2][3]=0,
  s=>s[1].changes.shift(),
  s=>s[0].ratio='14.18',
  s=>s[3].issued++,
  s=>s[2].before++,
]) {
  const altered=structuredClone(stages);
  mutate(altered);
  assert.throws(()=>reconcile(rows,altered),/ATTICA/);
}
console.log('Attica capital PASS (4 consolidations, 7 intervening movements)');
