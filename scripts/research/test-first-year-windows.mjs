import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build, releases, payrollsAt, evidenceQueue } from './first-year-windows.mjs';

const events = await releases();
assert.equal(events.length, 9);
const september = t => payrollsAt(events, t)['2026-09']?.value;
assert.equal(september('2026-10-02T12:29:59Z'), undefined);
assert.equal(september('2026-10-02T12:30:00Z'), 29000);
assert.equal(september('2026-11-06T13:29:59Z'), 29000);
assert.equal(september('2026-11-06T13:30:00Z'), 60000);
assert.equal(september('2026-12-04T13:30:00Z'), 3000);
assert.throws(() => september('2026-11-06'), /UTC_REQUIRED/);
const broken = structuredClone(events);
broken.find(e => e.id.startsWith('bls-payrolls-2026-10')).revisionsAtRelease[1].previous++;
assert.throws(() => payrollsAt(broken, '2026-12-11T00:00:00Z'), /REVISION_CHAIN/);

const report = await build();
assert.deepEqual(report, JSON.parse(await readFile('research/admission/2026-12-12/first-year-windows.json')));
assert(!report.publicationApproved && !report.modelInput && report.retrospectiveOnly);
const rows = report.listings.flatMap(l => l.rows);
assert.equal(rows.length, 52);
assert.equal(rows.filter(r => r.bothObserved).length, 45);
assert.equal(rows.filter(r => r.bothObserved && !r.overlapping.length).length, 22);
for (const row of rows) {
  const day = events.find(e => e.id === row.id).available_at.slice(0,10);
  assert(row.before.date < day && row.after.date > day);
  assert(!row.overlapping.includes(row.id));
}
const queue = report.evidenceQueue;
assert.equal(queue.length, 5);
assert.equal(queue[0].date, '2026-11-09');
assert.equal(queue[0].eventIds.length, 2);
assert.equal(queue.filter(q => q.diagnostic === 'ZERO_VOLUME_REQUIRES_DATED_PROOF').length, 3);
assert(!queue.some(q => q.status === 'NO_TRADE'));
assert.equal(queue.at(-1).status, 'POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE');
const wrong = [{ ...queue[0], mic: 'XOSL', sessions: [{date: queue[0].date, status: 'WRONG'}] }];
assert(evidenceQueue(report.listings, wrong).every(q => q.diagnostic === null));
console.log('First-year release windows PASS (8 listings, 52 windows, 5 evidence requests, payroll revisions)');
