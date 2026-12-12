import assert from 'node:assert/strict';
import { classifySession, firstYearArchive } from './first-year-archive.mjs';

const audit = await firstYearArchive('2026-12-12T06:00:00Z');
assert.equal(audit.publicationApproved, false);
assert.equal(audit.modelInput, false);
assert.doesNotMatch(JSON.stringify(audit), /"(open|close|high|low|volume|ciphertext|raw|bars)"\s*:/);
const [milan, oslo] = audit.markets;
assert.deepEqual(audit.markets.map(m => [m.market, m.through, m.completeSessions, m.completePairs, m.applicablePairs,
  m.volumeReviews.length]), [['XMIL', '2026-12-11', 12, 5028, 5031, 2], ['XOSL', '2026-12-11', 14, 3405, 3405, 11]]);
assert.deepEqual(oslo.pending, []);
assert.deepEqual(milan.requests.map(r => [r.date, r.symbol, r.mic]), [
  ['2026-12-10', 'IDNTT', 'EXGM'], ['2026-12-10', 'TFIN', 'MTAA'], ['2026-12-11', 'TFIN', 'MTAA'],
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
  assert.deepEqual(listing.releases.map(r => r.firstSubsequentSession), ['2026-12-10', '2026-12-11']);
}
const orange = audit.listings.find(l => l.symbol === 'OMG');
assert.deepEqual(orange.counts, { VERIFIED_BAR: 19, EVIDENCE_REQUIRED: 14, PAIR_ONLY: 9, NO_TRADE: 10, DAILY_TRADE: 1 });
assert.equal(orange.sessions.filter(s => s.originalGap && s.status === 'PAIR_ONLY').length, 6);
assert.equal(audit.listings.reduce((n, l) => n + l.counts.VERIFIED_BAR, 0), 116);
const early = await firstYearArchive('2026-12-10T13:30:00Z');
for (const l of early.listings) {
  assert.equal(l.sessions.at(-1).date, '2026-12-09');
  assert(l.releases.every(r => r.firstSubsequentSession === null));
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
