import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { inspectHistory } from './athens-history-check.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const dir = 'research/admission/athens/';
const raw = await readFile(dir + 'secondary-history-2026-12-11.json');
assert.equal(createHash('sha256').update(raw).digest('hex'), 'adeee8e2fcce84cd5603309106fae549d1aaf5ee73fbb32afef790474f1e49c1');
const report = JSON.parse(raw);
assert(!report.publicationApproved && !report.modelInput && !report.priceBasisVerified && !report.volumeVerified);
assert.doesNotMatch(raw.toString(), /"(open|high|low|close|volume|raw|prices)"\s*:/);
assert.deepEqual(report.results.map(r => r.sessions.length), [116, 12, 45]);
const weeks = report.results.flatMap(r => r.firstWeek);
assert.equal(weeks.length, 15);
assert(weeks.every(r => r.secondary === 'POSITIVE_VOLUME_INDICATION'));
assert.equal(weeks.filter(r => r.officialReview === 'FILE_REQUIRED').length, 11);
for (const row of report.results) {
  assert.equal(row.firstExecutionVerified, false);
  assert.equal(row.sampleOverlap.officialExecutionCount, row.sampleOverlap.secondaryPositiveCount);
  assert(row.sessions.every(s => s.date >= row.date && sessionCalendar(row.mic, s.date).open));
  assert.equal(row.sessions[0].date, row.date);
  assert.equal(row.sessions.at(-1).date, row.through);
}
const verallis = report.results.find(r => r.symbol === 'VRLS');
assert.deepEqual(verallis.beforeAdmission, ['2026-10-08', '2026-10-07']);
assert.equal(verallis.sessions.filter(s => s.status === 'ZERO_VOLUME_UNCONFIRMED').length, 5);
assert.equal(verallis.sessions.filter(s => s.status === 'POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE').length, 4);
assert.equal(verallis.releases.at(-1).nextSession, '2026-12-11');
assert.equal(verallis.releases.at(-1).secondary, 'POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE');

const record = JSON.parse(await readFile(dir + 'admissions-2026-12-12.json')).records.find(r => r.symbol === 'METK');
const source = (kind, body) => ({
  observedAt: '2026-12-12T06:00:00.000Z',
  raw: '<link rel="canonical" href="https://stockanalysis.com/quote/ath/METK/' + kind + '/">(ATH:METK) Currency is EUR ' + body,
});
const company = source('company', '<td>ISIN Number</td><td>GRS583003009</td>');
const block = 'cols:["t","o","h","l","c","a","v"],v:[["2026-11-26"],[1],[2],[.5],[1],[99],[100]]';
const run = (html, profile = company) => inspectHistory(record, profile, source('history', html), '2026-11-27');
assert.deepEqual(run(block).sessions.map(r => r.status), ['POSITIVE_VOLUME_INDICATION', 'MISSING']);
assert.equal(run(block.replace('[100]', '[null]')).sessions[0].status, 'REVIEW_REQUIRED');
assert.equal(run(block.replace('[100]', '[0]')).sessions[0].status, 'ZERO_VOLUME_UNCONFIRMED');
assert.throws(() => run(block + block), /TABLE/);
assert.throws(() => run(block.replace('[100]', '[]')), /DIMENSIONS/);
assert.throws(() => run(block.replace('11-26', '11-30')), /DATES/);
assert.throws(() => run(block, { ...company, raw: company.raw.replace('EUR', 'USD') }), /SOURCE/);
assert.throws(() => run(block, { ...company, raw: company.raw.replace(record.isin, 'GRS000000000') }), /ISIN/);
assert.throws(() => run(block.replace('"c","a"', '"a","c"')), /COLUMNS/);
console.log('Athens secondary evidence: 173 sessions, 15 early indications, 2 excluded dates and 9 exceptions PASS');
