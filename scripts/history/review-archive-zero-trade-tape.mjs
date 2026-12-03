import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { auditPublishedTapeCoverage } from '../audit/audit-euronext-trade-file.mjs';
import { archiveApprovedSessions, validateSnapshot, writeArchiveDocument } from '../cloudflare/archive-approved-session.mjs';
import { loadCompanyCatalog } from './company-register.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import { carriedDailyPrices, reviewedSessionClose, validSessionDate } from '../../daily-session-view.mjs';

const marketSegments = { XAMS: 'AMS', XBRU: 'BRU', XDUB: 'DUB', XLIS: 'LIS', XPAR: 'PAR' };
const hash = raw => createHash('sha256').update(typeof raw === 'string' ? raw : JSON.stringify(raw)).digest('hex');
const exact = (a, b) => a && a.isin === b.isin && a.mic === b.mic && a.symbol === b.symbol;
const state = (row, session) => ({ ...row, date: session });

export function assessTapeReference(before, presentDay, prior, priorDay, archiveTape) {
  const nowReference = reviewedSessionClose(state(before, presentDay));
  if (!nowReference || before.sourceClose.kind !== 'OFFICIAL_REFERENCE') return 'NO_VERIFIED_ZERO_VOLUME_REFERENCE';
  if (!archiveTape.venueRows[before.mic]) return 'NO_SAME_DAY_ACTIVITY_ON_LISTING_VENUE';
  if (archiveTape.hits.includes(before.isin)) return 'TAPE_CONTAINS_INSTRUMENT_NOTICE';
  if (!exact(prior, before)) return 'PREVIOUS_IDENTITY_NOT_VERIFIED';
  const priorReference = reviewedSessionClose(state(prior, priorDay))?.close ??
    carriedDailyPrices(state(prior, priorDay))?.close ?? (prior.status === 'TRADED' ? prior.bar?.close : null);
  if (priorReference !== nowReference.close) return 'NO_MATCHING_PREVIOUS_SESSION_REFERENCE';
  return null;
}

export async function reviewTapeArchive({ market, session, zip, apply = false, now = new Date(), dataDir = 'data' }) {
  const segment = marketSegments[market];
  if (!segment || !zip || !validSessionDate(session) || !sessionCalendar(market, session).open ||
      session > latestClosedSession(market, now)) throw Error('TAPE_ARCHIVE_INVALID_MARKET_OR_SESSION');
  const sourceUrl = 'https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/PREVIOUS_TRADING_DAY/' + segment;
  const catalog = await loadCompanyCatalog(market);
  let day = new Date(session + 'T12:00:00Z'), priorDay;
  for (let i = 0; i < 10; ++i) {
    day.setUTCDate(day.getUTCDate() - 1);
    const date = day.toISOString().slice(0, 10);
    if (sessionCalendar(market, date).open) { priorDay = date; break; }
  }
  if (!priorDay) throw Error('PREVIOUS_OPEN_SESSION_NOT_FOUND');
  const paths = [session, priorDay].map(date => join(dataDir, 'daily-sessions', market, date + '.json'));
  const load = () => Promise.all(paths.map(file => fs.readFile(file, 'utf8')));
  const raws = await load(), inputs = raws.map(hash);
  const [present, previous] = raws.map((raw, i) => {
    const doc = validateSnapshot(JSON.parse(raw), catalog, market);
    if (doc.session !== [session, priorDay][i]) throw Error('TAPE_ARCHIVE_DATE_MISMATCH');
    return doc;
  });
  const targets = present.results.filter(row => row.status === 'SESSION_UNVERIFIED' &&
    row.sourceClose?.kind === 'OFFICIAL_REFERENCE');
  if (!targets.length) return { market, session, actions: [], blocked: [], archive: null };
  const tape = await auditPublishedTapeCoverage(zip, session, targets.map(row => row.isin));
  const actions = [], blocked = [];
  for (const before of targets) {
    const prior = previous.results.find(row => exact(row, before));
    const reason = assessTapeReference(before, session, prior, priorDay, tape);
    const identity = { isin: before.isin, mic: before.mic, symbol: before.symbol, name: before.name };
    if (reason) { blocked.push({ ...identity, reason }); continue; }
    const proof = { session, previousSession: priorDay, identity, zeroVolumeReference: before.sourceClose,
      tapeSession: session, tapeSourceUrl: sourceUrl, tapeZipSha256: tape.zipSha256, tapeCsvSha256: tape.csvSha256,
      sameVenueActivity: tape.venueRows[before.mic], matchedInstrumentRows: 0, priorRowSha256: hash(prior) };
    const knownAt = now.toISOString(), reviewId = hash(proof);
    const after = { ...identity, status: 'NO_TRADES', bar: null, provider: 'euronext-live', sourceUrl: before.sourceClose.sourceUrl,
      evidence: { date: session, isin: before.isin, mic: before.mic, provider: 'euronext-live', status: 'NO_TRADES',
        scope: 'RETROSPECTIVE_SESSION_STATUS_ONLY', verification: 'OFFICIAL_ZERO_VOLUME_AND_DATED_TRADE_TAPE',
        knownAt, reviewedAt: knownAt, openingReference: before.sourceClose.close, referenceClose: before.sourceClose.close, volume: 0, reviewId, ...proof },
      priorUnverifiedEvidence: before };
    actions.push({ ...identity, reviewId, sourceCloseSha256: before.sourceClose.sourceSha256,
      displayedOpeningBasis: 'MATCHING_PREVIOUS_BEURSDAY_REFERENCE', after });
  }
  let archive = null;
  if (apply && actions.length) {
    const changes = new Map(actions.map(action => [action.isin, action.after]));
    const work = await fs.mkdtemp(join(tmpdir(), 'koersplein-tape-review-'));
    try {
      const proposed = { ...present, previousSnapshotGeneratedAt: present.previousSnapshotGeneratedAt ?? present.generatedAt,
        generatedAt: now.toISOString(), sessionEvidenceReviewedAt: now.toISOString(),
        results: present.results.map(row => changes.get(row.isin) ?? row) };
      await writeArchiveDocument(join(work, market, session + '.json'), proposed);
      archive = await archiveApprovedSessions({ dataDir, inputDir: work, markets: [market], now,
        replaySessions: [{ market, session }], reviewedSessionReplay: true,
        beforeArchive: async () => {
          if ((await load()).map(hash).some((value, i) => value !== inputs[i]) ||
              createHash('sha256').update(await fs.readFile(zip)).digest('hex') !== tape.zipSha256) {
            throw Error('TAPE_REVIEW_INPUT_CHANGED');
          }
        } });
      if (archive.errors.length || archive.conflicts.length) throw Error('TAPE_REVIEW_ARCHIVE_ISSUES ' + JSON.stringify(archive));
    } finally { await fs.rm(work, { recursive: true, force: true }); }
  }
  return { schemaVersion: 1, scope: 'APPROVED_DAILY_TAPE_REFERENCE_RECOVERY', reviewedAt: now.toISOString(), market,
    session, previousSession: priorDay, sessionInputs: inputs, sourceUrl, tape, actions: actions.map(({ after, ...summary }) => summary), blocked, archive };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [market, session, zip, output, flag] = process.argv.slice(2);
  if (!output || (flag && flag !== '--apply')) throw Error('Usage: node scripts/history/review-archive-zero-trade-tape.mjs MARKET DATE ZIP OUTPUT [--apply]');
  const report = await reviewTapeArchive({ market, session, zip, apply: flag === '--apply' });
  await writeArchiveDocument(output, report);
  console.log(JSON.stringify({ actions: report.actions.length, blocked: report.blocked.length, archive: report.archive }));
}
