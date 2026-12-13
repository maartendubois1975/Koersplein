import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { checkDays } from './transfer-history.mjs';
import { loadCandidateListingBoundaries } from '../history/candidate-listing-history.mjs';

const raw=await readFile('research/admission/2026-12-13/transfer-history.json');
assert.equal(createHash('sha256').update(raw).digest('hex'),'367a939c9b4b83b187644f6b9de0e887a48dafa03cf446cf772fe97d958282a7');
const {results}=JSON.parse(raw);
const {events}=await loadCandidateListingBoundaries();
assert.deepEqual(results.map(r=>r.coverage.count),[61,59,0,0]);
for (const r of results) {
  const e=events.find(x=>x.symbol===r.symbol);
  assert.deepEqual(r.predecessor,e.predecessor);
  assert(!r.importAllowed && !r.ipoEligible && r.post.enddate < e.startDate);
  assert.equal(r.status,e.type==='SEGMENT_TRANSFER'?'CURRENT_VENUE_RETURNED':'NO_EXACT_MIC');
}
const review=days=>checkDays(days.map(date=>({date})),'EXGM','2026-11-19','2026-11-22');
assert.deepEqual(review(['2026-11-19']).missing,['2026-11-20']);
assert.throws(()=>review(['2026-11-20','2026-11-20']),/CALENDAR/);
assert.throws(()=>review(['2026-11-21']),/CALENDAR/);
assert.throws(()=>review(['2026-11-23']),/CALENDAR/);
console.log('Transfer history PASS (4 predecessors, 120 rows held back)');
