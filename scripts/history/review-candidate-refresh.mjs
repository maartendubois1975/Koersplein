import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { mergeChartHistoryBars, sameSourcePrice, tradedHistoryRows } from '../../chart.js';
import { listingIdentity, validSessionDate } from '../../daily-session-view.mjs';
import { validateSnapshot } from '../cloudflare/archive-approved-session.mjs';
import { historyCoverage } from './history-coverage.mjs';
import { retainedHistorySource } from './retained-history-review.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import {
  corroboratedEuronextNoTrade, decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader,
} from './providers/euronext-live.mjs';
import { candidateReviewContext } from './archive-candidate-session-reviews.mjs';

const base = 'research/connection/2026-11-29';
const exchange = 'https://live.euronext.com/en/ajax/';
const hash = raw => createHash('sha256').update(raw).digest('hex');
const read = file => fs.readFile(file).then(JSON.parse);
const gzipRead = file => fs.readFile(file).then(gunzipSync);
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export function reconcileCandidateRefresh({ identity, overlap, rows, sessions, quote, archivedStatuses, start, end }) {
  const within = rows.filter(row => row.date >= start && row.date <= end);
  const checked = tradedHistoryRows(within);
  const anchorConflict = checked.conflicts.find(row => row.date === start);
  if (anchorConflict) return { status: 'OVERLAP_AMBIGUOUS', reason: anchorConflict.code };
  const sameDate = checked.bars.find(row => row.date === start);
  if (!sameDate) return { status: 'OVERLAP_MISSING' };
  try { mergeChartHistoryBars([overlap], [sameDate]); }
  catch {
    const differentFields = ['open', 'high', 'low', 'close'].filter(field => !sameSourcePrice(overlap[field], sameDate[field]));
    if (overlap.volume !== sameDate.volume) differentFields.push('volume');
    return { status: 'OVERLAP_CONFLICT', differentFields };
  }
  const expected = new Set(sessions);
  const offCalendar = checked.bars.filter(row => row.date !== start && !expected.has(row.date)).map(row => row.date);
  const statuses = new Map(archivedStatuses);
  const quoteDate = quote.retrievedAt?.slice(0, 10);
  const quoteConsistent = validSessionDate(quote.lastTradeDate) &&
    quote.lastTradeDate <= quoteDate &&
    !checked.bars.some(row => row.date <= quoteDate && row.date > quote.lastTradeDate);
  for (const row of within) {
    if (quoteConsistent && expected.has(row.date) && !statuses.has(row.date) &&
        corroboratedEuronextNoTrade(quote, row, row.date, quote.retrievedAt)) {
      statuses.set(row.date, { status: 'NO_TRADES' });
    }
  }
  // A separately verified trade may fill an omitted row, but must never override
  // a Trade-vs-Reference contradiction, an invalid row, or a duplicate source.
  const reportedDates = new Set(within.map(row => row.date));
  const recoveredArchiveDates = [];
  const archivedTradeContradictions = [];
  const reviewBars = checked.bars.filter(row => expected.has(row.date));
  const completeDates = new Set(reviewBars.map(row => row.date));
  for (const date of expected) {
    const stored = archivedStatuses.get(date);
    if (stored?.status !== 'TRADED' || completeDates.has(date)) continue;
    if (reportedDates.has(date)) {
      archivedTradeContradictions.push(date);
      continue;
    }
    const bar = stored.bar;
    if (bar?.date !== date || tradedHistoryRows([bar]).bars.length !== 1) {
      archivedTradeContradictions.push(date);
      continue;
    }
    reviewBars.push(bar);
    recoveredArchiveDates.push(date);
  }
  const analysis = historyCoverage({
    archive: { rows: reviewBars }, identity,
    statuses, sessions, start, cutoff: end,
  });
  const conflicts = [...new Set([
    ...checked.conflicts.map(row => row.date),
    ...analysis.coverage.statusConflicts.map(row => row.date),
    ...archivedTradeContradictions,
  ])].sort();
  const unresolved = new Set([...analysis.unverified, ...conflicts]);
  const missing = analysis.missing.filter(date => !unresolved.has(date));
  const noTrades = analysis.noTrades.filter(date => !unresolved.has(date));
  const referenceOnlyDates = [...new Set(within.filter(row => row.volume === 0 && row.open === null &&
    row.high === null && row.low === null && row.close > 0 && missing.includes(row.date)).map(row => row.date))].sort();
  const absentSourceDates = missing.filter(date => !reportedDates.has(date));
  const coveredWithoutTrade = new Set([...missing, ...noTrades, ...unresolved]);
  const observed = sessions.filter(date => !coveredWithoutTrade.has(date)).length;
  return { status: missing.length || unresolved.size || offCalendar.length ? 'REVIEW_INCOMPLETE' : 'WINDOW_COVERED',
    assessedSessions: sessions.length, observations: observed, confirmedArchiveMatches: analysis.coverage.confirmedArchiveDays - recoveredArchiveDates.length,
    ...(recoveredArchiveDates.length ? { recoveredArchiveDates: recoveredArchiveDates.sort() } : {}),
    noTradeDates: noTrades, unresolvedDates: [...unresolved].sort(), missingSessions: missing,
    conflictDates: conflicts, offCalendarDates: offCalendar, referenceOnlyDates, absentSourceDates };
}

function verifyOfficialRefresh(doc, identity, currency, start, end, now) {
  const key = identity.isin + '-' + identity.mic;
  if (doc.instrument?.isin !== identity.isin || doc.instrument?.mic !== identity.mic ||
      doc.instrument?.symbol !== identity.symbol || doc.instrument.currency !== currency ||
      doc.startDate !== start || doc.endDate !== end || doc.adjusted !== 'N' || doc.publicationApproved !== false ||
      doc.sourceUrl !== exchange + 'getHistoricalPricePopup/' + key || typeof doc.raw !== 'string' ||
      hash(doc.raw) !== doc.sourceSha256) throw Error('OFFICIAL_REFRESH_SOURCE_INVALID');
  const quote = doc.quote;
  if (quote?.sourceUrl !== exchange + 'getDetailedQuote/' + key || typeof quote.raw !== 'string' ||
      hash(quote.raw) !== quote.sourceSha256 || !Number.isFinite(Date.parse(quote.retrievedAt)) ||
      Date.parse(quote.retrievedAt) > now.getTime() || quote.retrievedAt.slice(0, 10) < end) throw Error('OFFICIAL_REFRESH_QUOTE_INVALID');
  const parsedQuote = parseEuronextQuoteHeader(decodeEuronextBody(quote.raw), { ...identity, currency });
  if (!parsedQuote.identityMatch || parsedQuote.currency !== currency ||
      Object.entries(parsedQuote).some(([field, value]) => quote[field] !== value)) throw Error('OFFICIAL_REFRESH_QUOTE_PROJECTION_CHANGED');
  const rows = parseEuronextHistoryRows(decodeEuronextBody(doc.raw));
  if (!same(rows, doc.rows)) throw Error('OFFICIAL_REFRESH_PRICE_PROJECTION_CHANGED');
  return rows;
}

function openSessions(mic, start, end) {
  const dates = [];
  for (const day = new Date(start + 'T12:00:00Z'); ; ) {
    day.setUTCDate(day.getUTCDate() + 1);
    const date = day.toISOString().slice(0, 10);
    if (date > end) return dates;
    if (sessionCalendar(mic, date).open) dates.push(date);
  }
}

export async function reviewCandidateRefresh({ officialDir, retainedDir, end, now = new Date() }) {
  if (!validSessionDate(end)) throw Error('CANDIDATE_REFRESH_DATE_INVALID');
  const results = [];
  const cadeler = await read('research/admission/2026-12-02/cadeler-correction.json');
  for (const [market, name] of [['XMIL', 'milan'], ['XOSL', 'oslo']]) {
    const { catalog, catalogSha256 } = await candidateReviewContext(market, end);
    if (end > latestClosedSession(market, now)) throw Error('CANDIDATE_REFRESH_SESSION_FUTURE');
    const [priorRaw, dailyRaw] = await Promise.all(['retained-coverage.json', 'snapshot.json'].map(file => fs.readFile(join(base, name, file))));
    const prior = JSON.parse(priorRaw);
    const snapshot = validateSnapshot(JSON.parse(dailyRaw), catalog, market);
    const daily = new Map(snapshot.results.map(row => [row.mic + ':' + row.isin, row]));
    const retained = new Map(prior.rows.map(row => [row.mic + ':' + row.isin, row]));
    if (prior.market !== market || prior.rows.length !== catalog.shares.length || retained.size !== prior.rows.length) {
      throw Error('CANDIDATE_RETAINED_REGISTER_MISMATCH');
    }
    const rows = [];
    for (const share of catalog.shares) {
      const identity = listingIdentity(share, market, end);
      const { storageKey, isin, mic, symbol } = identity;
      const observation = retained.get(storageKey);
      if (observation?.symbol !== symbol || observation.market !== market) throw Error('CANDIDATE_RETAINED_IDENTITY_MISMATCH');
      const key = { isin, mic, symbol };
      if (observation.status !== 'COMPLETE_RETAINED_OBSERVATIONS') {
        rows.push({ ...key, status: 'NO_REVIEWED_RETAINED_SERIES' });
        continue;
      }
      const start = observation.lastDate;
      if (!validSessionDate(start) || !/^[a-f0-9]{64}$/.test(observation.sourceSha256 ?? '') || start >= end) throw Error('CANDIDATE_RETAINED_DATE_INVALID');
      const proof = { retainedSourceSha256: observation.sourceSha256, retainedLastDate: start };
      let step = 'RETAINED';
      try {
        const raw = await gzipRead(join(retainedDir, observation.sourceSha256 + '.json.gz')).then(bytes => bytes.toString('utf8'));
        const { checked } = retainedHistorySource({ ...observation, raw, url: observation.sourceUrl, sha256: observation.sourceSha256 },
          identity, share.currency);
        const overlap = checked.bars.find(row => row.date === start);
        if (!overlap || checked.conflicts.some(row => row.date === start)) throw Error('RETAINED_ANCHOR_INVALID');
        step = 'OFFICIAL';
        const source = await gzipRead(join(officialDir, isin + '-' + mic + '.json.gz')).then(JSON.parse);
        const officialRows = verifyOfficialRefresh(source, identity, share.currency, start, end, now);
        proof.officialSourceSha256 = source.sourceSha256;
        proof.quoteSha256 = source.quote.sourceSha256;
        proof.quoteObservedAt = source.quote.retrievedAt;
        step = 'REVIEW';
        const statuses = new Map([[snapshot.session, daily.get(storageKey)]]);
        if (isin === cadeler.isin && mic === cadeler.market && !cadeler.correctedTapeMatchesOfficial) {
          statuses.set(cadeler.session, { status: 'SESSION_UNVERIFIED' });
        }
        const assessment = reconcileCandidateRefresh({ identity, overlap, rows: officialRows, sessions: openSessions(mic, start, end),
          quote: source.quote, archivedStatuses: statuses, start, end });
        rows.push({ ...key, ...proof, ...assessment });
      } catch (error) {
        rows.push({ ...key, ...proof, status: step + '_UNAVAILABLE',
          reason: error.code ?? error.message.match(/^[A-Z][A-Z_]+$/)?.[0] ?? 'SOURCE_RESPONSE_INVALID' });
      }
    }
    rows.sort((a, b) => a.isin.localeCompare(b.isin));
    const counts = {};
    for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
    const fields = ['assessedSessions', 'observations', 'confirmedArchiveMatches', 'noTradeDates',
      'missingSessions', 'referenceOnlyDates', 'unresolvedDates', 'conflictDates', 'recoveredArchiveDates'];
    const sessionTotals = Object.fromEntries(fields.map(field => [field, rows.reduce((total, row) =>
      total + (Array.isArray(row[field]) ? row[field].length : row[field] ?? 0), 0)]));
    results.push({ market, catalogSha256, retainedAssessmentSha256: hash(priorRaw), dailySnapshotSha256: hash(dailyRaw),
      companies: rows.length, counts, rows: rows.map(row =>
        Object.fromEntries(Object.entries(row).filter(([, value]) => !Array.isArray(value) || value.length))), sessionTotals });
  }
  return { schemaVersion: 1, scope: 'CANDIDATE_HISTORY_BRIDGE_REVIEW', publicationApproved: false, end, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [end, officialDir, retainedDir] = process.argv.slice(2);
  if (!officialDir || !retainedDir) throw Error('Usage: node scripts/history/review-candidate-refresh.mjs END OFFICIAL_DIR RETAINED_DIR');
  console.log(JSON.stringify(await reviewCandidateRefresh({ end, officialDir, retainedDir }), null, 2));
}
