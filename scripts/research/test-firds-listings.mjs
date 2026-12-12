import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { targets, inspect } from './firds-listings.mjs';
import { build, classify, eligibleEvents } from './listing-continuity.mjs';

const base = 'research/admission/2026-12-12/';
const raw = await readFile(base + 'firds-listings.json');
assert.equal(createHash('sha256').update(raw).digest('hex'), 'df79c03caea549cbde99247792c6c483bec1196961ed02e13d6363bec6c18c34');
const { rows } = JSON.parse(raw);
const expected = await targets();
assert.equal(new Set(rows.map(r => r.isin)).size,103);
assert.equal(rows.length,expected.length);
for (const [i,r] of rows.entries()) {
  for (const [k,v] of Object.entries(expected[i])) assert.equal(r[k],v);
  assert(!r.primaryVerified && !r.firstExecutionVerified && r.issuerRequested);
  assert(Date.parse(r.observedAt) >= Date.parse(r.publication));
}
const t = expected.find(r => r.symbol === 'CTUS');
const doc = { type_s:'parent', isin:t.isin, mic:t.mic, latest_received_flag:'1', never_published_flag:'0',
  publication_date:'2026-12-01T00:00:00Z', published_from_date:'2026-11-18T00:00:00Z',
  valid_from_date:'2026-11-18T00:00:00Z', lei:t.lei, gnr_notional_curr_code:'USD', gnr_cfi_code:'ESVUFR',
  mrkt_issr_trdng_rqst_flag:'Yes', mrkt_trdng_start_date:'2026-11-18T00:01:00Z', status:'UNCH' };
const check = (docs,numFound=docs.length) => inspect(t,{responseHeader:{status:0,params:{q:'isin:'+t.isin}},
  response:{docs,numFound,numFoundExact:true,start:0}},'2026-12-12T06:00:00Z');
assert.equal(check([doc]).currency,'NOK');
assert.equal(check([doc]).notionalCurrency,'USD');
assert.throws(() => check([doc],2), /INCOMPLETE/);
assert.throws(() => check([doc,doc]), /AMBIGUOUS/);
assert.throws(() => check([{...doc,lei:'other'}]), /IDENTITY/);
assert.throws(() => check([{...doc,publication_date:'2026-12-13T00:00:00Z'}]), /TIMING/);
assert.throws(() => check([{...doc,status:'TERM'}]), /BOUNDARY/);
const result = await build();
assert.deepEqual(JSON.parse(JSON.stringify(result)),JSON.parse(await readFile(base+'listing-continuity.json')));
assert.equal(result.firstYear.length,8);
assert.equal(result.firstYear.flatMap(r=>r.eventIds).length,52);
assert.equal(result.review.filter(r=>r.reason==='EXIT').length,4);
assert.equal(result.review.filter(r=>r.reason==='PREDECESSOR_REVIEW').length,17);
assert.deepEqual(result.references.filter(r=>!r.lineTenYearsAtWindowStart).map(r=>r.symbol),['ALPHA','ELHA']);
assert.equal(classify(rows.find(r=>r.symbol==='PERF')),'SEGMENT_HISTORY');
assert.deepEqual(eligibleEvents(rows.find(r=>r.symbol==='TPEIR'),[{id:'x',available_at:'2026-12-01T00:00:00Z'}]),[]);
console.log('ESMA FIRDS PASS (103 identities, 8 first-year listings, 52 release links, 4 exits)');
