import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parse, evaluate } from './athens-predecessors.mjs';
import { merger } from './athens-issuer-changes.mjs';
import { eligibleEvents } from './listing-continuity.mjs';
import { releases } from './first-year-windows.mjs';

const read = async (name,hash) => {
  const bytes = await readFile('research/admission/2026-12-12/'+name+'.json');
  if (hash) assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
  return JSON.parse(bytes);
};
const prior = await read('athens-predecessors','b1928554c83add08485db96f717bef2460c94567e653afcc1387b0d95fcca1b9');
const changes = await read('athens-issuer-changes','e1d52b46c0dc71f5b09703d928573e8156c6f2a7a7525d66a51acf2ed73e3d3b');
const {rows} = await read('firds-listings');
const events = await releases();
assert.equal(prior.results.length,17);
assert.equal(prior.results.filter(r => r.decision === 'SAME_LEI_CANDIDATE').length,9);
assert.equal(prior.results.filter(r => r.decision === 'UNPUBLISHED_RECORD').length,3);
assert.equal(changes.reviews.length,5);
for (const item of prior.results) {
  const current = rows.find(r => r.isin === item.isin);
  assert.deepEqual(evaluate(current,item.previous),item);
  assert(!item.spliceAllowed);
  assert.deepEqual(eligibleEvents(current,events),[]);
}
const target = prior.results.find(r => r.symbol === 'TPEIR');
const t = changes.reviews.find(r => r.symbol === 'TPEIR').transition;
assert.equal(t.oldIsin,'GRS014003032');
assert.equal(t.newIsin,'GRS831003009');
assert(t.lastTradingDate < t.effectiveDate && t.effectiveDate < t.newAdmission);
assert(!t.newIssuerIPO && !t.spliceAllowed && !t.firstExecutionVerified);
assert.deepEqual(t.exchange,{oldShares:1,newShares:1});
assert.throws(() => merger('',{},target),/MERGER_EVIDENCE/);
assert.equal(changes.reviews.filter(r => r.status === 'UNRESOLVED').length,4);
const payload = {responseHeader:{status:0,params:{q:'fixture'}},response:{start:0,numFoundExact:true,numFound:1,docs:[]}};
assert.throws(() => parse(payload,'fixture',target.start),/INCOMPLETE_HISTORY/);
payload.response.docs.push({status:'TERM',mic:'XATH',latest_received_flag:'1',never_published_flag:'0',
  mrkt_trdng_start_date:'2017-10-01',mrkt_trdng_trmination_date:'2025-12-19',publication_date:'2026-01-01'});
assert.throws(() => parse(payload,'fixture',target.start),/INVALID_HISTORY/);
console.log('Athens predecessor review PASS (17 cases, 5 LEI changes, Piraeus 1:1)');
