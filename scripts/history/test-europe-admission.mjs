import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { europeAdmissionPlan, europeAdmissionReport, candidateCollectionMarkets } from './europe-admission.mjs';
import { approvedCompanyUniverse, validateCompanyCatalog } from './company-register.mjs';
import { sessionCalendar, latestClosedSession } from './trading-calendar.mjs';

const scheduled = candidateCollectionMarkets();
assert.deepEqual(Object.keys(scheduled).sort(), ['XMIL', 'XOSL']);
const admission=await europeAdmissionReport();
assert.equal(admission.length,26);
assert.equal(admission.find(r=>r.mic==='XETR').referenceResearch.decisions.FRANKFURT_IPO_REVIEW,304);
const altered=structuredClone(europeAdmissionPlan);altered.markets.find(r=>r.mic==='XETR').referenceReview.sha256='0'.repeat(64);
await assert.rejects(()=>europeAdmissionReport({plan:altered}),/REFERENCE_REVIEW_CHANGED/);
const preview = JSON.parse(await fs.readFile('research/admission/athens/candidate-companies.json'));
const contract = JSON.parse(await fs.readFile('data/company-register-contracts.json')).catalogPreviews.XATH;
validateCompanyCatalog(preview, contract);
const admitted = new Set((await approvedCompanyUniverse()).flatMap(m => m.shares.map(s => s.isin)));
assert.equal(preview.shares.length, 89);
const classified = JSON.parse(await fs.readFile('research/admission/athens/classification-review-2026-12-03.json')).candidates;
assert(preview.shares.every(s => classified.some(c =>
  c.isin === s.isin && c.ticker === s.symbol && c.venue === s.primaryMic && c.issuerEvidence === s.issuerEvidence)));

assert(preview.shares.every(s => !admitted.has(s.isin)));
assert.deepEqual(preview.shares.reduce((n, s) => ({...n, [s.primaryMic]: (n[s.primaryMic] ?? 0) + 1}), {}), { XATH: 82, ENAX: 7 });
const changed = structuredClone(europeAdmissionPlan);
changed.markets.find(row => row.mic === 'XATH').collectEnabled = true;
assert.throws(() => candidateCollectionMarkets(changed), /COLLECTION_ROUTE_NOT_READY/);
changed.markets[0].inventoryFile = 'data/../../private.json';
assert.throws(() => candidateCollectionMarkets(changed), /MARKET_INVALID/);
assert.equal(sessionCalendar('XATH', '2026-04-10').open, false);
assert.equal(sessionCalendar('ENAX', '2027-05-03').open, false);
assert.equal(sessionCalendar('XATH', '2026-12-04').open, true);
assert.equal(latestClosedSession('ENAX', new Date('2026-12-04T15:59:00Z')), '2026-12-03');
assert.equal(latestClosedSession('XATH', new Date('2026-12-04T16:01:00Z')), '2026-12-04');
console.log('26 European inventories, 89 Athens identities, calendar boundaries and existing two-market scheduler PASS');
