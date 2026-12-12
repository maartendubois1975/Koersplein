import { reviewTreviExit } from './milan-exit.mjs';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { buildListingWorldContext } from './listing-world-context.mjs';
import { candidateRecentCoverage } from '../history/candidate-recent-coverage.mjs';
import { buildCandidateListingHistory, candidateRetirements } from '../history/candidate-listing-history.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const catalogs = {
  XMIL: 'research/milan/2026-11-26/approved-companies.json',
  XOSL: 'research/oslo/2026-11-28/candidate-companies.json',
};
const matches = listing => row => row.isin === listing.isin && row.mic === listing.mic;
const hash = raw => createHash('sha256').update(raw).digest('hex');

// A reviewed pair in the encrypted backfill does not establish a trade.
// Keep gaps in the original listing history visible even when a pair exists.
export function classifySession({ bar, noTrade, archive, repair, volume }) {
  if ((bar && noTrade) || (bar && archive === 'REFERENCE') || (noTrade && archive === 'TRADED') ||
      (volume && repair)) throw Error('CONFLICTING_FIRST_YEAR_EVIDENCE');
  if (bar) return 'VERIFIED_BAR';
  if (noTrade || archive === 'REFERENCE') return 'NO_TRADE';
  if (volume) return 'PAIR_VOLUME_UNVERIFIED';
  if (repair || !archive) return 'EVIDENCE_REQUIRED';
  if (archive === 'TRADED') return 'DAILY_TRADE';
  if (archive === 'HISTORICAL_PAIR') return 'PAIR_ONLY';
  throw Error('UNKNOWN_FIRST_YEAR_EVIDENCE');
}

async function marketReview(market, now) {
  const raw = await readFile(catalogs[market]);
  const catalog = JSON.parse(raw);
  if (catalog.mic !== market) throw Error('WRONG_FIRST_YEAR_CATALOG');
  const catalogSha256 = hash(raw);
  const review = await candidateRecentCoverage({ catalog, catalogSha256, now, size: 60 });
  // Page back to the earliest encrypted archive as the rolling window moves.
  while (review.days[0].date > '2026-11-13') {
    const previous = new Date(review.days[0].date + 'T12:00:00Z');
    previous.setUTCDate(previous.getUTCDate() - 1);
    previous.setUTCHours(22);
    const older = await candidateRecentCoverage({ catalog, catalogSha256, now: previous, size: 60 });
    if (older.through >= review.days[0].date) throw Error('OVERLAPPING_ARCHIVE_PAGE');
    for (const field of ['days', 'repairs', 'volumeReviews']) review[field].unshift(...older[field]);
  }
  const daily = new Map();
  for (const day of review.days.filter(d => d.source === 'REVIEWED_FORWARD_ARCHIVE')) {
    const bytes = await readFile('research/admission/daily/' + day.date + '/' + market + '.json');
    const base = JSON.parse(bytes);
    if (base.market !== market || base.session !== day.date || base.catalogSha256 !== catalogSha256 ||
        base.review.identityChecks !== catalog.shares.length || !Array.isArray(base.review.noTradeListings)) throw Error('INCOMPLETE_FIRST_YEAR_IDENTITIES');
    daily.set(day.date, { review: base.review, sha256: hash(bytes) });
  }
  const recent = review.days.slice(-14);
  const sum = key => recent.reduce((n, d) => n + d[key], 0);
  const original = review.repairs.filter(row => row.date >= recent[0].date);
  const exit = market === 'XMIL' ? reviewTreviExit(catalog, recent, daily, original, review.volumeReviews) : null;
  const excluded = exit?.excluded ?? [];
  const pending = original.filter(row => !(row.isin === exit?.isin && row.mic === exit.mic &&
    excluded.some(d => d.date === row.date)));
  const applicablePairs = sum('applicable') - excluded.length;
  const completePairs = sum('completePairs') - excluded.filter(d => d.archivedReference).length;
  if (completePairs + pending.length !== applicablePairs) throw Error('EXIT_PAIR_TOTALS');
  const requests = pending.filter(row => row.sourceReason === 'CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED').map(row => {
    const { date, mic, isin, symbol } = row;
    const base = daily.get(date);
    const instrument = isin + '-' + mic;
    const prefix = 'https://live.euronext.com/en/ajax/';
    return { date, mic, isin, symbol, reviewSha256: base.sha256, tapeCsvSha256: base.review.provenance.tapeCsvSha256,
      quoteUrl: prefix + 'getDetailedQuote/' + instrument,
      historyUrl: prefix + 'getHistoricalPricePopup/' + instrument,
      post: { adjusted: 'N', startdate: date, enddate: date, nbSession: '100000' } };
  });
  const summary = { market, catalogSha256, from: recent[0].date, through: review.through,
    completeSessions: recent.filter(d => d.archived && !pending.some(r => r.date === d.date)).length,
    completePairs, applicablePairs, pending, requests,
    ...(exit && { exit, originalTotals: { applicablePairs: sum('applicable'), completePairs: sum('completePairs') } }),
    volumeReviews: review.volumeReviews.filter(row => row.date >= recent[0].date) };
  return { summary, catalog, review, daily, retired: await candidateRetirements(catalog) };
}

// Retrospective inventory of the current checkout, never a point-in-time model input.
export async function firstYearArchive(asOf) {
  const context = await buildListingWorldContext({ asOf });
  const now = new Date(asOf);
  if (now.getTime() > Date.now()) throw Error('FUTURE_FIRST_YEAR_CUTOFF');
  const { results } = await buildCandidateListingHistory({ includeSourceTiming: true });
  const markets = await Promise.all(Object.keys(catalogs).map(m => marketReview(m, now)));
  const listings = context.listings.map(listing => {
    const { isin, mic, symbol, startDate, firstYearEndExclusive } = listing;
    const { catalog, review, daily, retired } = markets.find(m => m.catalog.mic === parentMic(mic));
    const same = matches(listing);
    const share = catalog.shares.filter(s => s.isin === isin && s.primaryMic === mic);
    if (share.length !== 1 || share[0].symbol !== symbol) throw Error('FIRST_YEAR_IDENTITY_MISMATCH');
    const stop = retired.find(same)?.effectiveDate ?? firstYearEndExclusive;
    const original = results.find(same);
    const visible = Date.parse(original.observedAt) <= now.getTime();
    const sessions = [];
    for (let d = new Date(startDate); d <= now; d.setUTCDate(d.getUTCDate() + 1)) {
      const date = d.toISOString().slice(0, 10);
      if (date >= firstYearEndExclusive || date >= stop || date > review.through) break;
      if (!sessionCalendar(mic, date).open) continue;
      const day = review.days.find(row => row.date === date);
      const repair = review.repairs.find(row => row.date === date && same(row));
      const volume = review.volumeReviews.some(row => row.date === date && same(row));
      const base = daily.get(date);
      let archive = null;
      if (day?.archived && !repair) {
        if (!base) archive = 'HISTORICAL_PAIR';
        else if (volume) archive = 'PRICE_ONLY';
        else if (base.review.noTradeListings.some(same)) archive = 'REFERENCE';
        else if (base.review.unresolved.some(same)) throw Error('UNRESOLVED_FIRST_YEAR_TRADE');
        else archive = 'TRADED';
      }
      const bar = listing.verifiedPriceDates.includes(date);
      const noTrade = visible && original.noTradeDates.includes(date);
      const status = classifySession({ bar, noTrade, archive, repair, volume });
      sessions.push({ date, status, archive, originalGap: visible && original.missingSessions.includes(date),
        ...(base && { reviewSha256: base.sha256 }) });
    }
    // A conservative full session after release, never a same-day or weekend reaction.
    const releases = context.events.filter(e => listing.eventIds.includes(e.id)).map(e => {
      const local = new Intl.DateTimeFormat('sv-SE', { timeZone: sessionCalendar(mic, startDate).timezone });
      const released = local.format(new Date(e.available_at));
      return { id: e.id, firstSubsequentSession: sessions.find(s => s.date > released)?.date ?? null };
    });
    const counts = {};
    for (const { status } of sessions) counts[status] = (counts[status] ?? 0) + 1;
    return { isin, mic, symbol, startDate, firstYearEndExclusive, sourceUrl: listing.sourceUrl,
      historySha256: visible ? original.sourceSha256 : null, counts, sessions, releases };
  });
  return { schemaVersion: 1, scope: 'RETROSPECTIVE_FIRST_YEAR_AUDIT', publicationApproved: false,
    modelInput: false, asOf, markets: markets.map(m => m.summary), events: context.events, listings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await firstYearArchive(process.argv[2]), null, 2));
}
