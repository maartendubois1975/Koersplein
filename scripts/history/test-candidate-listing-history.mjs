import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import os from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { auditOrangeMediaGaps, auditCandidatePredecessors, buildCandidateListingHistory, reviewListingHistory, candidateListingHistoryDir, loadCandidateListingBoundaries } from './candidate-listing-history.mjs';
import { sessionCalendar } from './trading-calendar.mjs';
import { reviewCandidateSession } from './candidate-session-review.mjs';
import { appendHistoryDocument, archiveApprovedSessions } from '../cloudflare/archive-approved-session.mjs';
import { publishTestHistory } from './publish-test-history.mjs';
const read = file => fs.readFile(file).then(JSON.parse);
const now = new Date('2026-11-29T12:00:00Z');
const report = await buildCandidateListingHistory({ now });
assert.deepEqual(report, await read(candidateListingHistoryDir + '/review.json'));
assert.equal(report.companies, 10); assert.equal(report.completeDays, 196);
assert.equal(report.quarantinedRows, 1649); assert.equal(report.currentWindowsCovered, 9);
assert.equal(report.requiresPredecessorHistory, 5);
const events = (await read(candidateListingHistoryDir + '/boundaries.json')).events;
const root = await fs.mkdtemp(join(os.tmpdir(), 'listing-history-'));
try {
 for (const [market, name, file] of [['XOSL','oslo','research/oslo/2026-11-28/candidate-companies.json'],
   ['XMIL','milan','research/milan/2026-11-26/approved-companies.json']]) {
  const full = await read(file), rows = report.results.filter(r => full.shares.some(s => s.isin === r.isin));
  const catalog = { ...full, shares: full.shares.filter(s => rows.some(r => r.isin === s.isin)) };
  const dataDir = join(root, market, 'data'), inputDir = join(root, market, 'input'), historyDir = join(dataDir, 'history');
  await fs.mkdir(historyDir, { recursive: true }); await fs.mkdir(inputDir, { recursive: true });
  for (const row of rows) {
   assert(row.bars.every(bar => bar.date >= row.startDate));
   assert.equal(row.issuerLifetimeComplete, false); assert.equal(row.publicationApproved, false);
   const share = catalog.shares.find(s => s.isin === row.isin);
   const identity = { ...share, mic: row.mic, storageKey: row.mic + ':' + row.isin };
   const first = appendHistoryDocument(null, identity, row.currency, row.bars, {
     provider: { name: 'euronext-live', role: 'candidate-listing-review', metadata: { backfillComplete: false } } });
   assert.deepEqual(first.conflicts, []);
   const again = appendHistoryDocument(first.document, identity, row.currency, row.bars);
   assert.equal(again.added, 0); assert.deepEqual(again.document, first.document);
   await fs.writeFile(join(historyDir, identity.storageKey + '.json'), JSON.stringify(first.document));
   const event = events.find(e => e.isin === row.isin);
   const source = JSON.parse(gunzipSync(await fs.readFile(candidateListingHistoryDir + '/' + row.isin + '-' + row.mic + '.json.gz')));
   const tampered = structuredClone(source); tampered.raw += ' ';
   assert.throws(() => reviewListingHistory(share, tampered, event, { now }), /SOURCE_CHANGED/);
   assert.throws(() => reviewListingHistory({ ...share, primaryMic: 'XAMS' }, source, event, { now }), /IDENTITY_MISMATCH/);
   assert.throws(() => reviewListingHistory(share, { ...source, adjusted: 'Y' }, event, { now }), /WINDOW_MISMATCH/);
   const alteredQuote = structuredClone(source); alteredQuote.quote.lastTradeDate = '2026-01-01';
   assert.throws(() => reviewListingHistory(share, alteredQuote, event, { now }), /QUOTE_PROJECTION_CHANGED/);
   alteredQuote.quote.raw += ' ';
   assert.throws(() => reviewListingHistory(share, alteredQuote, event, { now }), /QUOTE_BYTES_CHANGED/);
  }
  const prior = await read('research/connection/2026-11-29/' + name + '/snapshot.json');
  const snapshot = { ...prior, results: prior.results.filter(r => catalog.shares.some(s => s.isin === r.isin)) };
  snapshot.counts = {}; for (const r of snapshot.results) snapshot.counts[r.status] = (snapshot.counts[r.status] || 0) + 1;
  await fs.writeFile(join(inputDir, 'daily-session-' + market + '.json'), JSON.stringify(snapshot));
  const options = { dataDir, inputDir, markets: [market], loadCatalog: async () => catalog };
  const archived = await archiveApprovedSessions(options); assert.deepEqual(archived.errors, []); assert.deepEqual(archived.conflicts, []);
  const saved = await fs.readFile(join(dataDir, 'daily-session-' + market + '.json'), 'utf8');
  await archiveApprovedSessions(options); assert.equal(await fs.readFile(join(dataDir, 'daily-session-' + market + '.json'), 'utf8'), saved);
  const projected = await publishTestHistory({ markets: [{ ...catalog, canonicalHistoryOnly: true }], historyDir,
    outputDir: join(root, market, 'public'), now, fetchImpl() { throw Error('NO_NETWORK'); } });
  assert.equal(projected[market], rows.length);
  for (const row of rows) {
   const chart = await read(join(root, market, 'public', row.mic + ':' + row.isin + '.json'));
   assert(chart.bars.every(bar => bar.date >= row.startDate)); assert.equal(chart.bars.length, row.bars.length);
  }
  const evidence = JSON.parse(gunzipSync(await fs.readFile('research/connection/2026-11-29/' + name + '/official-source.json.gz')));
  evidence.session = '2026-10-16';
  await assert.rejects(reviewCandidateSession(full, evidence, { session: evidence.session }, { now }), /BEFORE_CURRENT_LISTING/);
 }
} finally { await fs.rm(root, { recursive: true, force: true }); }
const alteredRoot = await fs.mkdtemp(join(os.tmpdir(), 'listing-boundary-proof-'));
try {
 await fs.mkdir(join(alteredRoot, 'data')); await fs.mkdir(join(alteredRoot, candidateListingHistoryDir), { recursive: true });
 await fs.copyFile('data/company-register-contracts.json', join(alteredRoot, 'data/company-register-contracts.json'));
 const changed = await read(candidateListingHistoryDir + '/boundaries.json'); changed.events[0].startDate = '2026-01-01';
 await fs.writeFile(join(alteredRoot, candidateListingHistoryDir, 'boundaries.json'), JSON.stringify(changed));
 await assert.rejects(loadCandidateListingBoundaries(alteredRoot), /BOUNDARY_REVIEW_CHANGED/);
} finally { await fs.rm(alteredRoot, { recursive: true, force: true }); }
const omg = report.results.find(r => r.symbol === 'OMG');
assert.equal(omg.noTradeDates.length, 4); assert.equal(omg.missingSessions.length, 20);
assert(!omg.currentWindowCovered);
console.log('Ten real listing histories: 196 days, 1649 quarantined predecessor/reference rows, nine current windows, 4 proved no-trade/20 unknown dates, immutable archive→chart replay PASS');

const predecessors = await auditCandidatePredecessors();
assert.deepEqual(predecessors.map(({ symbol, candidateDays, rowsBeforePredecessor, rowsInSuccessorPeriod, quoteMatchesProbe }) =>
  [symbol, candidateDays, rowsBeforePredecessor, rowsInSuccessorPeriod, quoteMatchesProbe]), [
  ['CDLR', 0, 0, 17, true],
  ['CAPT', 175, 1, 3, false],
  ['ITD', 496, 0, 5, false],
  ['MTVFR', 285, 174, 25, true],
  ['ADV', 408, 0, 30, true],
]);
assert(predecessors.every(row => row.admittedDays === 0 && row.conflicts === 0));
const osloProof = await read('research/admission/2026-12-02/oslo-historical-calendar-review.json');
for (const [year, proof] of Object.entries(osloProof.years)) {
 const sessions = [];
 for (let day = new Date(year + '-01-01T12:00:00Z'); day.getUTCFullYear() === Number(year); day.setUTCDate(day.getUTCDate() + 1)) {
  if ([0, 6].includes(day.getUTCDay())) continue;
  sessions.push(sessionCalendar('XOSL', day.toISOString().slice(0, 10)));
 }
 assert.deepEqual(sessions.filter(day => !day.open).map(day => day.date), proof.exchangeClosedWeekdays);
 assert.deepEqual(sessions.filter(day => day.halfDay).map(day => day.date), proof.exchangeHalfDays);
 assert.equal(sessions.filter(day => day.open).length, proof.expectedTradingDays);
 assert.match(proof.sourceSha256, /^[a-f0-9]{64}$/);
 for (const day of sessions.filter(day => day.halfDay)) {
  assert(day.open);
  assert.equal(day.sourceUrl, proof.sourceUrl);
 }
}
assert.equal(sessionCalendar('XOSL', '2019-12-30').open, true);
assert.equal(sessionCalendar('MERK', '2019-12-31').open, false);
assert.equal(sessionCalendar('XOSL', '2020-12-28').open, true);
assert.match(sessionCalendar('XOSL', '2020-12-28').sourceUrl, /Deadlines/);
assert.throws(() => sessionCalendar('XOSL', '2014-12-30'), /YEAR_NOT_APPROVED/);
assert.equal(sessionCalendar('XOSL', '2021-03-31').halfDay, true);
assert.equal(sessionCalendar('XOSL', '2021-04-01').open, false);
assert.equal(sessionCalendar('XOSL', '2021-04-06').open, true);
assert.equal(sessionCalendar('XOSL', '2021-12-31').open, false);
for (const [year, expectedDays] of [[2013, 252], [2014, 252], [2015, 254], [2016, 256], [2017, 254], [2018, 252], [2019, 252], [2020, 255], [2021, 256], [2022, 256]]) {
 let openDays = 0;
 for (let date = new Date(year + '-01-01T12:00:00Z'); date.getUTCFullYear() === year; date.setUTCDate(date.getUTCDate() + 1)) {
  const session = sessionCalendar('EXGM', date.toISOString().slice(0, 10));
  if (session.open) openDays++;
  assert.equal(session.halfDay, false);
 }
 assert.equal(openDays, expectedDays);
}
// Boxed dates close only after-hours trading. Ordinary cash sessions stay open.
for (const date of ['2013-03-25', '2014-06-02', '2015-08-03', '2016-12-30']) {
 assert.equal(sessionCalendar('EXGM', date).open, true);
}
for (const date of ['2013-08-15', '2014-12-24', '2015-04-03', '2016-03-28']) {
 assert.equal(sessionCalendar('MTAA', date).open, false);
}
assert.equal(sessionCalendar('MTAA', '2020-12-24').open, false);
assert.equal(sessionCalendar('MTAA', '2021-12-31').open, false);
assert.equal(sessionCalendar('MTAA', '2022-08-15').open, false);
assert.equal(sessionCalendar('MTAA', '2022-08-16').open, true);
assert.equal(sessionCalendar('MTAA', '2022-06-02').open, true);
assert.match(sessionCalendar('MTAA', '2021-06-02').sourceUrl, /Calendario-Borsa-2021/);
assert.equal(sessionCalendar('MTAA', '2018-07-18').open, true);
assert.equal(sessionCalendar('EXGM', '2019-04-18').open, true);
assert.equal(sessionCalendar('EXGM', '2017-06-02').open, true);
assert.throws(() => sessionCalendar('XMIL', '2012-12-28'), /YEAR_NOT_APPROVED/);
assert.equal(sessionCalendar('EXGM', '2024-08-15').open, false);
assert.equal(sessionCalendar('EXGM', '2024-08-16').open, true);
console.log('Five predecessor boundaries, quarantined source rows, and historical Oslo/Milan session calendar PASS');

const orangeGapAudit = await auditOrangeMediaGaps({ now });
assert.deepEqual(orangeGapAudit.reportedWithoutVolumeByComparisonSource, omg.missingSessions);
assert.deepEqual(orangeGapAudit.missingSessions, omg.missingSessions);
assert.deepEqual(orangeGapAudit.confirmedNoTradeDates, omg.noTradeDates);
assert.equal(orangeGapAudit.publicationApproved, false);
assert.equal(predecessors.find(row => row.symbol === 'ITD').terminalSessionCorroboration.kind, 'PRIMARY_VENUE');
const capitalTankers = predecessors.find(row => row.symbol === 'CAPT').terminalSessionCorroboration;
assert.equal(capitalTankers.kind, 'SECONDARY_WITHOUT_MIC');
assert.equal(capitalTankers.values.volume, 108214);
console.log('Orange Media no-volume corroboration stays unconfirmed, predecessor terminal sessions retain source scope');
