import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const r = JSON.parse(readFileSync(new URL('./classification-review-2026-12-03.json', import.meta.url)));
assert.equal(r.publicationAllowed, false);
assert.equal(r.scheduleAllowed, false);
assert.equal(r.dispositions.length, r.coverageByVenue.XATH + r.coverageByVenue.ENAX);
assert.equal(r.dispositions.length, Object.values(r.counts).reduce((a,b) => a+b, 0));
assert.equal(r.candidates.length, r.counts.CANDIDATE_OPERATING_PRIMARY);
assert.equal(new Set(r.dispositions.map(x=>x.isin)).size, r.dispositions.length);
assert.equal(new Set(r.dispositions.map(x=>x.ticker)).size, r.dispositions.length);
const counts = Object.create(null);
const byIsin = new Map(r.dispositions.map(x=>[x.isin,x]));
for (const x of r.dispositions) {
  counts[x.decision] = (counts[x.decision] ?? 0) + 1;
  for (const field of ['open','high','low','close','volume','prices']) assert.ok(!(field in x));
}
assert.deepEqual({...counts}, r.counts);
for (const x of r.candidates) {
  assert.equal(byIsin.get(x.isin)?.ticker, x.ticker);
  assert.equal(byIsin.get(x.isin)?.venue, x.venue);
  assert.equal(byIsin.get(x.isin)?.decision, 'CANDIDATE_OPERATING_PRIMARY');
  assert.match(x.issuerEvidence, /^https:\/\//);
  assert.ok(Number.isInteger(x.datedExecutionSamples)&&x.datedExecutionSamples>0);
  assert.equal(x.currency, 'EUR');
  for (const field of ['open','high','low','close','volume','prices']) assert.ok(!(field in x));
}
for (const t of ['ANDRO','CNLCAP','CAIROMEZ','PVMEZZ','MTLN','SB','SBLK','EUROB','TELL','XYLEP']) {
  assert.ok(!r.candidates.some(x=>x.ticker===t));
}
console.log('ATHENS_CLASSIFICATION_REVIEW_PASSED');
