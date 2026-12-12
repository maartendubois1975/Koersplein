import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { replayAthensIssuers, reviewAthensIssuers } from './athens-issuer-review.mjs';

const directory = 'research/admission/athens/';
const report = await replayAthensIssuers();
assert.deepEqual(report, JSON.parse(await readFile(directory + 'gleif-decisions-2026-12-12.json')));
assert.equal(report.publicationApproved, false);
assert.equal(report.scheduleAllowed, false);
const rows = report.results;
assert.equal(new Set(rows.map(r => r.lei)).size, 89);
assert.equal(rows.filter(r => r.mic === 'XATH').length, 82);
assert.equal(rows.filter(r => r.mic === 'ENAX').length, 7);
assert(rows.every(r => r.inverseConfirmed && !r.currentPrimaryListingVerified && !r.operatingCompanyVerified));
assert.equal(rows.filter(r => r.separateInstruments.length).length, 12);
const siblings = rows.flatMap(r => r.separateInstruments.map(s => s.isin));
assert.equal(siblings.length, 25);
assert.equal(new Set([...siblings, ...rows.map(r => r.isin)]).size, 114);
assert.equal(rows.find(r => r.symbol === 'TPEIR').separateInstruments.length, 8);

const catalog = JSON.parse(await readFile(directory + 'candidate-companies.json'));
const { responses } = JSON.parse(gunzipSync(await readFile(report.sourceFile)));
assert.equal(responses.length, 203);
const first = rows[0];
function changed(url, edit) {
  const sources = structuredClone(responses);
  const rec = sources.find(r => r.url === url);
  const doc = JSON.parse(rec.raw);
  edit(doc);
  rec.raw = JSON.stringify(doc);
  rec.sha256 = createHash('sha256').update(rec.raw).digest('hex');
  return () => reviewAthensIssuers(catalog, sources);
}
assert.throws(changed(first.relationshipUrl, d => d.data.pop()), /INCOMPLETE_COPY/);
assert.throws(changed(first.relationshipUrl, d => d.data[0].attributes.lei = rows[1].lei), /WRONG_ISSUER/);
assert.throws(changed(first.relationshipUrl, d => d.data[0] = d.data[1]), /INVERSE_MISMATCH/);
assert.throws(changed(first.sourceUrl, d => d.meta.goldenCopy.publishDate = '2026-12-13T00:00:00Z'), /INCOMPLETE_COPY/);
assert.throws(changed(first.sourceUrl, d => d.links.first = rows[1].sourceUrl), /RESPONSE_SCOPE/);
assert.throws(changed(first.sourceUrl, d => d.data[0].attributes.registration.status = 'LAPSED'), /ISSUER_REVIEW/);
assert.throws(() => reviewAthensIssuers(catalog, responses.filter(s => s.sha256 !== first.separateInstruments[0].sourceSha256)), /MISSING_OR_SHARED_SOURCE/);
assert.throws(() => reviewAthensIssuers(catalog, [...responses, responses[0]]), /SOURCE_CHANGED/);
assert.throws(() => reviewAthensIssuers({ ...catalog, publicationApproved: true }, responses), /ATHENS_SCOPE/);
console.log('Athens 89 unique issuers, 114 separate ISINs, 203 GLEIF responses, no primary or publication inference PASS');
