import assert from 'node:assert/strict';
import { classifySession, firstYearArchive } from './first-year-archive.mjs';

const autumnSessions = l => ['OMG', 'OUTLT', 'VLCC'].includes(l.symbol) ? ['2026-10-15', '2026-11-16'] : [];
const audit = await firstYearArchive('2026-12-12T06:00:00Z');
assert.equal(audit.publicationApproved, false);
assert.equal(audit.modelInput, false);
assert.doesNotMatch(JSON.stringify(audit), /"(open|close|high|low|volume|ciphertext|raw|bars)"\s*:/);
const [milan, oslo] = audit.markets;
assert.deepEqual(audit.markets.map(m => [m.market, m.through, m.completeSessions, m.completePairs, m.applicablePairs,
  m.volumeReviews.length]), [['XMIL', '2026-12-11', 13, 5025, 5026, 2], ['XOSL', '2026-12-11', 14, 3405, 3405, 11]]);
assert.deepEqual(oslo.pending, []);
assert.deepEqual(milan.requests.map(r => [r.date, r.symbol, r.mic]), [
  ['2026-12-10', 'IDNTT', 'EXGM'],
]);
for (const r of milan.requests) {
  assert.equal(r.post.adjusted, 'N');
  assert.equal(r.post.startdate, r.date);
  assert.equal(r.post.enddate, r.date);
  assert(r.historyUrl.endsWith('/' + r.isin + '-' + r.mic));
  assert.match(r.tapeCsvSha256, /^[0-9a-f]{64}$/);
  assert.match(r.reviewSha256, /^[0-9a-f]{64}$/);
}
assert.equal(audit.listings.length, 5);
for (const listing of audit.listings) {
  const dates = listing.sessions.map(s => s.date);
  assert.equal(dates[0], listing.startDate);
  assert.equal(dates.at(-1), '2026-12-11');
  assert.deepEqual(dates, [...new Set(dates)].sort());
  assert.deepEqual(listing.releases.map(r => r.firstSubsequentSession), [...autumnSessions(listing), '2026-12-07', '2026-12-10', '2026-12-11']);
}
const orange = audit.listings.find(l => l.symbol === 'OMG');
assert.deepEqual(orange.counts, { VERIFIED_BAR: 19, EVIDENCE_REQUIRED: 14, PAIR_ONLY: 9, NO_TRADE: 10, DAILY_TRADE: 1 });
assert.equal(orange.sessions.filter(s => s.originalGap && s.status === 'PAIR_ONLY').length, 6);
assert.equal(audit.listings.reduce((n, l) => n + l.counts.VERIFIED_BAR, 0), 116);
const early = await firstYearArchive('2026-12-10T13:30:00Z');
for (const l of early.listings) {
  assert.equal(l.sessions.at(-1).date, '2026-12-09');
  assert.deepEqual(l.releases.map(r => r.firstSubsequentSession), [...autumnSessions(l), '2026-12-07', null, null]);
}
assert.throws(() => classifySession({ bar: true, archive: 'REFERENCE' }), /CONFLICTING/);
assert.throws(() => classifySession({ noTrade: true, archive: 'TRADED' }), /CONFLICTING/);
assert.throws(() => classifySession({ volume: true, repair: {} }), /CONFLICTING/);
assert.equal(classifySession({ volume: true, archive: 'PRICE_ONLY' }), 'PAIR_VOLUME_UNVERIFIED');
assert.equal(classifySession({ repair: {} }), 'EVIDENCE_REQUIRED');
console.log('First-year archive, closed sessions, pending trade definitions, separate volume and release timing PASS');

const { inspectDefinition } = await import('./recheck-trade-definitions.mjs');
const request = milan.requests[0];
const quote = '<p class="address__text">Euronext Growth Milan CH1118852594 - Stock</p><span id="header-instrument-currency">EUR</span>';
const tr = cells => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
const header = tr(['Date', 'Open', 'High', 'Low', 'Close', 'Last', 'Volume']);
const row = tr(['10/12/2026', 10, 12, 9, 11, 12, 400]);
const run = (html, identity = quote) => inspectDefinition(request, async (url, options) => {
  if (url === request.quoteUrl) return new Response(identity);
  assert.equal(options.method, 'POST');
  assert.equal(options.body.get('adjusted'), 'N');
  return new Response(header + html);
});
const checked = await run(row);
assert.equal(checked.status, 'TAPE_REVIEW_REQUIRED');
assert.equal(checked.lastVersusClose, 'DIFFERENT');
assert.equal(checked.volumeVerified, false);
assert.equal(checked.tradeDefinitionResolved, false);
assert.equal(checked.publicationApproved, false);
assert.equal((await run(row + row)).reason, 'SESSION_OR_BAR');
assert.equal((await run(row.replace('10/12', '11/12'))).reason, 'SESSION_OR_BAR');
assert.equal((await run(row, quote.replace('EUR', 'NOK'))).reason, 'IDENTITY');
assert.equal((await inspectDefinition(request, async () => new Response('', { status: 503 }))).reason, 'HISTORY_HTTP_503');
await assert.rejects(inspectDefinition({ ...request, post: { ...request.post, adjusted: 'Y' } }), /INVALID_TRADE_REQUEST/);
console.log('Unadjusted definition probe, identity, exact session, duplicate and outage rejection PASS');

const { reviewTreviExit } = await import('./milan-exit.mjs');
const { readFile } = await import('node:fs/promises');
assert.deepEqual(milan.originalTotals, { applicablePairs: 5031, completePairs: 5028 });
assert.deepEqual(milan.exit.excluded.map(r => [r.date, r.reason, r.archivedReference]), [
  ['2026-12-07', 'SUSPENDED', true], ['2026-12-08', 'SUSPENDED', true],
  ['2026-12-09', 'DELISTED', true], ['2026-12-10', 'DELISTED', false], ['2026-12-11', 'DELISTED', false],
]);
const catalog = JSON.parse(await readFile('research/milan/2026-11-26/approved-companies.json'));
const date = '2026-12-09';
const { review } = JSON.parse(await readFile('research/admission/daily/' + date + '/XMIL.json'));
const runExit = () => reviewTreviExit(catalog, [{ date, archived: true }], new Map([[date, { review }]]), [], []);
const reference = review.noTradeListings.find(r => r.symbol === 'TFIN');
review.tradeConflicts.push(reference);
assert.throws(runExit, /TREVI_EXIT_CONFLICT/);
review.tradeConflicts.pop();
reference.lastTradeDate = '2026-12-08';
assert.throws(runExit, /TREVI_EXIT_CONFLICT/);
assert.equal(reviewTreviExit(catalog, [{ date: '2026-12-04' }], new Map(), [], []).excluded.length, 0);
console.log('Trevi suspension, delisting, conflicting trade and last trading boundary PASS');

const { classifyGap, checkMilanGaps } = await import('./milan-gap-review.mjs');
const gap = { date, open: null, high: null, low: null, close: 1, volume: 0, lastTradePrice: null };
assert.equal(classifyGap([gap], date), 'ZERO_VOLUME_REQUIRES_DATED_PROOF');
assert.equal(classifyGap([{ ...gap, volume: 1 }], date), 'VOLUME_WITHOUT_OPEN_REQUIRES_TAPE');
assert.equal(classifyGap([{ ...gap, volume: null }], date), 'RECONCILIATION_REQUIRED');
assert.equal(classifyGap([], date), 'MISSING_ROW');
assert.throws(() => classifyGap([gap, gap], date), /DUPLICATE_GAP_DATE/);
await assert.rejects(checkMilanGaps(async () => new Response('wrong identity')), /MILAN_QUOTE_SCOPE/);
const saved = JSON.parse(await readFile('research/admission/2026-12-12/milan-gap-status.json'));
assert.equal(saved.publicationApproved, false);
assert.deepEqual(saved.results[0].sessions, [{ date: '2026-12-10', status: 'VOLUME_WITHOUT_OPEN_REQUIRES_TAPE' }]);
assert.deepEqual(saved.results[1].sessions, orange.sessions.filter(s => s.status === 'EVIDENCE_REQUIRED')
  .map(s => ({ date: s.date, status: 'ZERO_VOLUME_REQUIRES_DATED_PROOF' })));
console.log('Milan missing rows, unknown volume and volume without open kept separate PASS');
