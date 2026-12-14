import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {release} from './european-policy.mjs';
import {build} from './policy-windows.mjs';
import {validatePointInTimeEvents} from './external-signals.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/2026-12-14/'+n+'.json'));
const {events}=await read('european-policy');
validatePointInTimeEvents(events);
assert.equal(events.length,14);
assert.equal(events.filter(x=>x.action==='RAISE').length,4);
for(const e of events){
  assert.match(e.sourceSha256,/^[a-f0-9]{64}$/);
  assert.ok(Date.parse(e.observedAt)>Date.parse(e.available_at));
  if(e.effectiveDate) assert.ok(e.effectiveDate>e.available_at.slice(0,10));
}
assert.throws(()=>release('', '2026-02-05','ECB'),/ECB_RELEASE/);
assert.throws(()=>release('', '2026-01-22','NB'),/NB_RELEASE/);
const html='<meta property="article:published_time" content="9/24/2026 10:00:00&#x202F;AM"><h1>Policy rate raised to 4.50%</h1><span class="time">10:00</span>';
assert.equal(release(html,'2026-09-24','NB').available_at,'2026-09-24T08:00:00Z');
assert.throws(()=>release(html,'2026-09-25','NB'),/NB_RELEASE/);
const out=await build();
assert.deepEqual(out,await read('policy-windows'));
const pairs=out.targets.flatMap(p=>p.observations);
assert.equal(pairs.length,14);
assert.equal(pairs.filter(w=>w.pairedBoth).length,6);
assert.equal(pairs.filter(w=>w.review.retrospectiveComplete).length,2);
assert.equal(out.targets.find(x=>x.symbol==='OUTLT').observations[0].before,null);
const athens=out.secondary.flatMap(p=>p.observations);
assert.equal(athens.length,4);
assert.ok(athens.every(w=>!w.secondaryConsistent&&!w.excluded.includes('EIS')));
for(const p of [...out.targets,...out.secondary]) for(const w of p.observations){
  const day=events.find(e=>e.id===w.id).available_at.slice(0,10);
  assert.ok(day>=p.start&&(!w.before||w.before.date<day)&&w.after.date>day);
}
console.log('European policy PASS');
