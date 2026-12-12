import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { replayAthensIssuers } from './athens-issuer-review.mjs';
import { firstYearReview, projectListing, sectorComparisons } from './athens-listing-age.mjs';

const raw = await readFile('research/admission/athens/listing-age-2026-12-12.json');
assert.equal(createHash('sha256').update(raw).digest('hex'), 'b78f82ef7c5a4eea2dbe6564d49f18e1d14f28c4d02a74ed81234905937b6a9a');
const report = JSON.parse(raw);
const { results } = await replayAthensIssuers();
const { rows, asOf } = report;
assert.equal(report.modelInput, false);
assert.equal(report.publicationApproved, false);
assert.equal(rows.length, 89);
for (const [i, row] of rows.entries()) {
  const issuer = results[i];
  for (const key of ['localIssuerId', 'lei', 'symbol', 'mic', 'isin']) assert.equal(row[key], issuer[key]);
  assert.deepEqual(row.stockLinks, [row.symbol]);
  assert.equal(row.primaryVerified, false);
  assert.equal(row.firstTradeVerified, false);
  assert.deepEqual(row.sources.map(s => s.sourceUrl), [issuer.issuerEvidence, issuer.issuerEvidence + '/related-instruments']);
  assert(row.sources.every(s => /^[a-f0-9]{64}$/.test(s.sha256) && s.observedAt.startsWith(asOf)));
}
assert.deepEqual(rows.filter(r => r.establishedYear === null).map(r => r.symbol), ['QLCO']);
assert.deepEqual(firstYearReview(rows, '2026-12-11'), []);
assert.deepEqual(firstYearReview(rows, asOf), ['ADPS', 'METK', 'VRLS']);
assert.deepEqual(firstYearReview(rows, '2027-07-02'), ['METK', 'VRLS']);
assert.deepEqual(sectorComparisons(rows, asOf), report.sectorComparisons);
assert.deepEqual(report.sectorComparisons.map(r => r.peers.length), [1, 6, 1]);

const issuer = results[0];
const source = (suffix, html) => ({ observedAt: rows[0].sources[0].observedAt,
  raw: '<link rel="canonical" href="' + issuer.issuerEvidence + suffix + '" />' + html });
const profile = source('', '<th>Year of Establishment</th><td>1927</td><th>Date of Listing</th><td>1976.08.30</td>' +
  '<th>Sector / Sub-sector</th><td>Basic Resources / Textile Products</td><th>Market Segment</th><td>MAIN MARKET (2017.12.11)</td>');
const stock = '<tr><td><a href="/en/market-data/instruments/stocks/AAAK">AAAK</a></td><td class="field--product mobile-hidden">Stock</td></tr>';
const project = html => projectListing(issuer, profile, source('/related-instruments', html));
assert.equal(project(stock).issuerListingDate, '1976-08-30');
assert.throws(() => project(stock + stock), /STOCK_LINK/);
assert.throws(() => project(stock.replace('Stock', 'Bond')), /STOCK_LINK/);
assert.throws(() => project(stock.replaceAll('AAAK', 'HTO')), /STOCK_LINK/);
profile.raw = profile.raw.replace('MAIN MARKET', 'EN.A. Growth');
assert.throws(() => project(stock), /SEGMENT/);
console.log('Athens 89 issuer profiles and stock links, three first-year candidates, eight sector comparisons PASS');
