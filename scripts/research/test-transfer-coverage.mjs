import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { compare } from './transfer-coverage.mjs';
import { releases } from './first-year-windows.mjs';

async function pinned(name,sha) {
  const raw = await readFile('research/admission/2026-12-13/transfer-'+name+'.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),sha);
  return JSON.parse(raw);
}
const register = await pinned('register','f492c6e54bd7b9e0cba4c4e5263fb916826b80d4404fc8cbec0de97ec0ba71b8');
const report = await pinned('coverage','d11d72be66ea9d1d3477f30f6b76237e957ca36506b59ee4f0b26ef16bd5fff2');
assert.equal(report.importAllowed,false);
assert.deepEqual(report.results.map(r=>[r.symbol,r.count,r.positiveInRange,r.missing]),[['CAPT',175,175,[]],['ITD',228,227,[]]]);
assert.deepEqual(report.results[0].closedReferences.sort(),['2026-04-02','2026-05-14','2026-05-25']);
assert.deepEqual(report.results[1].exceptions,[{date:'2026-08-31',status:'ZERO_REQUIRES_DATED_PROOF'}]);
const events = await releases();
for (const r of report.results) {
  const entry = register.results.find(t=>t.isin===r.isin && t.oldMic===r.oldMic);
  assert.ok(entry.first<=entry.from && entry.from<=r.start && r.end===entry.end && r.end<entry.start && !entry.ipoEligible);
  assert.equal(r.windows.length,6);
  for (const w of r.windows) {
    assert.ok(events.some(e=>e.id===w.id && e.available_at===w.available_at && e.sourceSha256===w.sourceSha256));
    assert.ok(w.date>w.available_at.slice(0,10) && w.date<=r.end);
  }
}
const trade = {date:'2026-04-01',volume:1,open:1,high:1,low:1,close:1,lastTradePrice:1};
const test = (rows,control=rows)=>compare(rows,control,'MERK','2026-04-01','2026-04-08',[{available_at:'2026-03-31T23:30:00Z'}]);
assert.throws(()=>test([trade,trade]),/CARDINALITY/);
assert.throws(()=>test([trade],[{...trade,close:2}]),/MISMATCH/);
assert.throws(()=>test([{...trade,date:'2026-04-02'}]),/CLOSED_ACTIVITY/);
const gap = test([trade]);
assert.equal(gap.windows[0].date,'2026-04-07');
assert.equal(gap.windows[0].status,'MISSING');
assert.deepEqual(gap.missing,['2026-04-07','2026-04-08']);
console.log('Transfer coverage PASS');
