import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { candidates, parseNotice, firstWeek, admissionReview } from './athens-admissions.mjs';

const { records } = JSON.parse(await readFile('research/admission/athens/admissions-2026-12-12.json'));
assert.equal(records.length, 3);
for (const r of records) {
  assert.equal(r.primaryVerified, false);
  assert.equal(r.firstExecutionVerified, false);
  assert.equal(new Date(r.published).toISOString(), r.availableAt);
  assert.equal(firstWeek(r).days[0].date, r.date);
  assert(r.pdfUrl.startsWith('https://athens.euronext.com/sites/default/files/'));
  for (const key of ['indexSha256', 'pageSha256', 'pdfSha256']) assert.match(r[key], /^[a-f0-9]{64}$/);
}
const metk = records.find(r => r.symbol === 'METK');
const profile = candidates.find(r => r.symbol === 'METK');
const form = 'DATE: 26/11/2026 1543 Κλάδος/Sector GRS583003009 125.236.000 (ΚΟ) / (CR) Share: METK / METK ' +
  'As of November 26, 2026, the 125,236,000 (CR) shares of the company “METKA” are admitted to trading on the Main Market of Euronext Athens, ' +
  'under the “Construction” sector. The OASIS Code is “METK”, the ISIN Code is GRS583003009 and the start price is not a trade.';
assert.equal(parseNotice(profile, form).shares, metk.shares);
for (const field of ['125.236.000', 'Main Market', '1543', 'November 26', 'GRS583003009', 'METK / METK']) {
  assert.throws(() => parseNotice(profile, form.replace(field, 'wrong')), /ATHENS_/);
}
const file = (day, trade) => Buffer.from('SYMBOL DATE CLOSE B/S VOLUME HIGH LOW VALUE TRANS OPEN ISIN\n' +
  'METK ' + day + '/11/2026 10 B ' + (trade ? '5 11 9 50 1 10' : '0 0 0 0 0 0') + ' GRS583003009\n');
const files = new Map([['2026-11-27', file('27', true)]]);
assert.equal(firstWeek(metk, files).firstExecutionVerified, false);
files.set(metk.date, file('26', false));
assert.equal(firstWeek(metk, files).firstReportedExecution, '2026-11-27');
assert.equal(firstWeek(metk, files).firstExecutionVerified, true);
files.set(metk.date, file('26', true));
assert.equal(firstWeek(metk, files).firstReportedExecution, metk.date);
assert.throws(() => firstWeek({ ...metk, date: '2026-11-25' }, files), /WEEK_SCOPE/);
const review = await admissionReview('2026-12-12T13:00:00.000Z');
assert.equal(review.modelInput, false);
assert.deepEqual(review.results.map(r => r.sessions.filter(d => d.status === 'FILE_REQUIRED').length), [5, 1, 5]);
assert.deepEqual(review.results.map(r => r.eventIds.length), [5, 3, 5]);
const before = await admissionReview('2026-10-14T12:29:59.000Z');
const at = await admissionReview('2026-10-14T12:30:00.000Z');
assert.deepEqual(before.results.map(r => r.eventIds), [[], []]);
assert.deepEqual(at.results.map(r => r.eventIds), [['bls-cpi-2026-09-first-release'], ['bls-cpi-2026-09-first-release']]);
assert.equal(at.results[1].sessions.at(-1).date, '2026-10-13');
await assert.rejects(admissionReview('invalid'), /ATHENS_CUTOFF/);
console.log('Athens three admission boundaries, no implied executions, 15 sessions and time-gated CPI PASS');
