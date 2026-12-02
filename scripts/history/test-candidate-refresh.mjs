import assert from 'node:assert/strict';
import { reconcileCandidateRefresh } from './review-candidate-refresh.mjs';

const identity = { mic: 'EXGM', isin: 'CH1118852594', symbol: 'IDNTT' };
const start = '2026-11-27', end = '2026-12-01', monday = '2026-11-30';
const bar = (date, volume = 2000) => ({ date, open: 2.82, high: 2.82, low: 2.82, close: 2.82, volume });
const overlap = bar(start), last = bar(end);
const reference = { date: monday, open: null, high: null, low: null, close: 2.82, volume: 0 };
const defaults = { identity, start, end, overlap, sessions: [monday, end],
  quote: { identityMatch: true, lastTradeDate: start, retrievedAt: monday + 'T20:00:00Z' },
  archivedStatuses: new Map(), rows: [overlap, reference, last] };
const review = changes => reconcileCandidateRefresh({ ...defaults, ...changes });

assert.deepEqual(review(), { status: 'WINDOW_COVERED', assessedSessions: 2,
  observations: 1, confirmedArchiveMatches: 0, noTradeDates: [monday],
  unresolvedDates: [], missingSessions: [], conflictDates: [], offCalendarDates: [], referenceOnlyDates: [], absentSourceDates: [] });
assert.deepEqual(review({ rows: [bar(start, 2001), reference, last] }), { status: 'OVERLAP_CONFLICT', differentFields: ['volume'] });
assert.deepEqual(review({ rows: [overlap, last] }).absentSourceDates, [monday]);
assert.equal(review({ rows: [reference, last] }).status, 'OVERLAP_MISSING');
const contradictedQuote = review({ quote: { ...defaults.quote, retrievedAt: end + 'T20:00:00Z' } });
assert.deepEqual(contradictedQuote.missingSessions, [monday]);
assert.deepEqual(contradictedQuote.referenceOnlyDates, [monday]);
assert.deepEqual(review({ archivedStatuses: new Map([[monday, { status: 'SESSION_UNVERIFIED' }]]) }).unresolvedDates, [monday]);
assert.deepEqual(review({ archivedStatuses: new Map([[end, { status: 'TRADED', bar: bar(end, 2001) }]]) }).conflictDates, [end]);
assert.equal(review({ archivedStatuses: new Map([[end, { status: 'TRADED', bar: last }]]) }).confirmedArchiveMatches, 1);
assert.deepEqual(review({ rows: [...defaults.rows, bar('2026-11-28')] }).offCalendarDates, ['2026-11-28']);
assert.deepEqual(review({ rows: [...defaults.rows, bar(end, 2001)] }).conflictDates, [end]);
console.log('Candidate history bridge requires exact overlap, proof of no trade and consistent archived trades PASS');
