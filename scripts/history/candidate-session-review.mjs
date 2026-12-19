import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { validateCompanyCatalog } from './company-register.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';
import { latestClosedSession } from './trading-calendar.mjs';
import { collectApprovedSession } from '../cloudflare/approved-daily-session.mjs';
import { parseEuronextHistoryRows, decodeEuronextBody, corroboratedEuronextNoTrade, parseEuronextQuoteHeader } from './providers/euronext-live.mjs';
import { candidateRetirements, loadCandidateListingBoundaries } from './candidate-listing-history.mjs';
import { reconcileTradeDetails } from '../audit/reconcile-euronext-trade-details.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const contracts = JSON.parse(await fs.readFile(new URL('../../data/company-register-contracts.json', import.meta.url)));

export async function reviewCandidateSession(catalog, evidence, tape, { now = new Date(), exchangeReview = null, laterTradeNotices = [] } = {}) {
  const market = catalog.mic, contract = contracts.catalogPreviews?.[market];
  if (!contract) throw Error('CANDIDATE_REGISTER_REQUIRED');
  validateCompanyCatalog(catalog, contract);
  const boundaries = await loadCandidateListingBoundaries();
  for (const share of catalog.shares) {
    const event = boundaries.events.find(row => row.isin === share.isin && row.mic === share.primaryMic);
    if (event && evidence.session < event.startDate) throw Error('CANDIDATE_SESSION_BEFORE_CURRENT_LISTING');
  }
  if (evidence.market !== market || evidence.session !== tape.session ||
      evidence.session > latestClosedSession(market, now) ||
      !Number.isFinite(Date.parse(evidence.observedAt)) || new Date(evidence.observedAt) > now ||
      evidence.results.length !== catalog.shares.length) throw Error('CANDIDATE_SESSION_CONTEXT_MISMATCH');
  const retirements = await candidateRetirements(catalog);
  const isRetired = listing => retirements.some(event => evidence.session >= event.effectiveDate &&
    event.isin === listing.isin && event.mic === listing.mic);
  const laterNoticeListings = new Set();
  for (const notice of laterTradeNotices) {
    if (!validSessionDate(notice.publicationDate) || notice.executionDate !== evidence.session || notice.publicationDate <= evidence.session ||
        notice.publicationDate > now.toISOString().slice(0, 10) ||
        !catalog.shares.some(share => share.isin === notice.isin && share.primaryMic === notice.mic)) {
      throw Error('CANDIDATE_LATER_NOTICE_CONTEXT_MISMATCH');
    }
    const appliedCancellation = notice.modification === 'CANC' && tape.cancelledTradeIds?.some(row =>
      row.mic === notice.mic && row.isin === notice.isin && row.tradeId === notice.tradeId);
    if (!appliedCancellation) laterNoticeListings.add(notice.mic + ':' + notice.isin);
  }
  const byIsin = new Map();
  const official = [];
  for (const source of evidence.results) {
    const share = catalog.shares.find(row => row.isin === source.isin);
    if (!share || byIsin.has(source.isin) || source.symbol !== share.symbol ||
        source.mic !== share.primaryMic || source.currency !== share.currency) throw Error('CANDIDATE_SOURCE_IDENTITY_MISMATCH');
    byIsin.set(source.isin, source);
    if (source.error || isRetired(source)) { official.push({ ...share, mic: share.primaryMic, bar: null }); continue; }
    const expectedUrl = 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + share.isin + '-' + share.primaryMic;
    if (source.sourceUrl !== expectedUrl || hash(source.raw) !== source.sourceSha256) throw Error('CANDIDATE_SOURCE_BYTES_CHANGED');
    const quote = source.quote;
    const failures = candidateQuoteFailures(quote, share, now);
    if (failures.length) {
      // Only a catalog position and fixed codes may leave the private review.
      throw Error('CANDIDATE_QUOTE_IDENTITY_MISMATCH catalogIndex=' +
        catalog.shares.indexOf(share) + ' failed=' + failures.join(','));
    }
    if (quote.raw !== undefined) {
      if (typeof quote.raw !== 'string' || hash(quote.raw) !== quote.sourceSha256) throw Error('CANDIDATE_QUOTE_BYTES_CHANGED');
      const projected = parseEuronextQuoteHeader(decodeEuronextBody(quote.raw), { ...share, mic: share.primaryMic });
      if (Object.entries(projected).some(([field, value]) => quote[field] !== value)) throw Error('CANDIDATE_QUOTE_PROJECTION_CHANGED');
    }
    const rows = parseEuronextHistoryRows(decodeEuronextBody(source.raw), { includePriceDefinitions: true });
    if (JSON.stringify(rows) !== JSON.stringify(source.rows)) throw Error('CANDIDATE_SOURCE_PROJECTION_CHANGED');
    const selected = rows.filter(bar => bar.date === evidence.session);
    if (selected.length > 1) throw Error('CANDIDATE_AMBIGUOUS_SESSION_ROWS');
    official.push({ ...share, mic: share.primaryMic, bar: selected[0] ?? null });
  }
  const review = reconcileTradeDetails(tape, official);
  const reviewed = new Map(review.listings.map(row => [row.isin, row]));
  const promoted = new Map();
  if (exchangeReview) {
    if (market !== 'XMIL' || exchangeReview.scope !== 'CANDIDATE_EXCHANGE_CORROBORATION' ||
        exchangeReview.publicationApproved !== false || exchangeReview.session !== evidence.session ||
        !Array.isArray(exchangeReview.listings) || !exchangeReview.listings.length) throw Error('CANDIDATE_EXCHANGE_REVIEW_CONTEXT');
    for (const decision of exchangeReview.listings) {
      const row = reviewed.get(decision.isin), source = byIsin.get(decision.isin);
      const url = new URL(decision.sourceUrl);
      const fields = Object.keys(decision.values);
      if (!row?.trades || row.status !== 'DEFINITION_REVIEW' || promoted.has(row.isin) ||
          row.mic !== decision.mic || row.symbol !== decision.symbol || row.currency !== decision.currency ||
          source.sourceSha256 !== decision.sourceSha256 ||
          row.lastTradeMatches !== true || row.officialIntegrityIssues.length ||
          decision.tapeTradeCount !== row.trades.trades ||
          url.origin !== 'https://www.borsaitaliana.it' || url.searchParams.get('isin') !== row.isin ||
          row.differences.length !== 1 || fields.length !== 1 || fields[0] !== row.differences[0] ||
          !['low', 'volume'].includes(fields[0]) ||
          !Number.isFinite(decision.values[fields[0]]) || decision.values[fields[0]] !== row.official[fields[0]] ||
          decision.exchangeTradeCount < row.trades.trades || !Number.isSafeInteger(decision.exchangeTradeCount) ||
          (fields[0] === 'volume' && (decision.exchangeTradeCount === row.trades.trades || row.official.volume <= row.trades.totalVolume))) {
        throw Error('CANDIDATE_EXCHANGE_REVIEW_MISMATCH ' + decision.isin);
      }
      promoted.set(row.isin, decision);
    }
  }
  const sourceRegistry = { markets: { [market]: { status: 'APPROVED', officialDailyProvider: 'euronext-live',
    dailySources: [{ provider: 'euronext-live', role: 'PRIMARY' }] } } };
  const snapshot = await collectApprovedSession({
    market, session: evidence.session, catalog, now, sourceRegistry,
    registry: { async fetchDaily() { throw Error('REVIEW_HAS_NO_UNREVIEWED_SOURCE_FALLBACK'); } },
    official: async instrument => {
      const source = byIsin.get(instrument.isin), row = reviewed.get(instrument.isin);
      const common = { date: evidence.session, provider: 'euronext-live', sourceUrl: source.sourceUrl };
      if (isRetired(instrument)) return { ...common, status: 'SESSION_UNVERIFIED',
        reasonCode: row.trades ? 'CANDIDATE_RETIRED_LISTING_TAPE_CONFLICT' : 'CANDIDATE_LISTING_RETIRED' };
      if (source.error) return { ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_SOURCE_ERROR' };
      if (laterNoticeListings.has(instrument.mic + ':' + instrument.isin)) return {
        ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_LATER_TRADE_NOTICE_REQUIRES_REVIEW',
      };
      if (corroboratedEuronextNoTrade(source.quote, row.official, evidence.session, source.quote.retrievedAt) && !row.trades) {
        return { ...common, status: 'NO_TRADES', verification: 'OFFICIAL_LAST_EXECUTED_DATE_AND_ZERO_VOLUME_SESSION',
          lastTradeDate: source.quote.lastTradeDate, quoteSourceUrl: source.quote.sourceUrl,
          quoteSha256: source.quote.sourceSha256 };
      }
      const trades = row.trades, officialRow = row.official;
      if (row.status === 'ZERO_VOLUME_WITHOUT_TAPE') return {
        ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_ZERO_VOLUME_NEEDS_DATED_TRADE_PROOF',
      };
      if (row.volumeMatches && trades?.totalVolume > 0 && trades.offBookVolume === trades.totalVolume &&
          !trades.first && officialRow?.open === null && officialRow.high === null && officialRow.low === null) {
        return { ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_OFF_BOOK_ONLY_OHLC_UNAVAILABLE' };
      }
      const corroboration = promoted.get(instrument.isin);
      const priceConfirmed = row.differences.length === 1 && row.differences[0] === 'volume' &&
        row.lastTradeMatches === true && !trades.modifications && !trades.conflictingTradeIds?.length &&
        !row.officialIntegrityIssues.length;
      if (!corroboration && priceConfirmed) return {
        ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED',
        priceVerification: { method: 'OFFICIAL_OHLC_MATCHES_TRADE_TAPE', open: officialRow.open, close: officialRow.close },
      };

      if (!corroboration && (!row.executionMatches || !row.volumeMatches)) return {
        ...common, status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED',
      };
      const bar = Object.fromEntries(['date', 'open', 'high', 'low', 'close', 'volume'].map(field => [field, row.official[field]]));
      return { ...common, status: 'TRADED', bar, ...(corroboration ? {
        verification: 'EXCHANGE_CORROBORATED_CANDIDATE_BAR',
        corroborationSourceUrl: corroboration.sourceUrl,
      } : {}) };
    },
  });
  const summary = {
    schemaVersion: 1, scope: 'CANDIDATE_SOURCE_REPLAY', market, session: evidence.session,
    approved: catalog.shares.length, observed: review.observed, volumeMatches: review.volumeMatches,
    lastTradeMatches: review.lastTradeMatches, referenceCloseDifferences: review.referenceCloseDifferences,
    definitionUnresolved: review.definitionUnresolved,
    ...(exchangeReview ? { exchangeCorroborated: [...promoted.keys()].sort() } : {}),
    noTradeConfirmed: snapshot.counts.NO_TRADES ?? 0, unconfirmed: snapshot.counts.SESSION_UNVERIFIED ?? 0,
    issuerIdentities: new Set(catalog.shares.map(share => share.issuerId)).size,
    sourceErrors: evidence.results.filter(row => row.error).length,
    sourceRows: tape.eligibleRows, identitiesVerified: evidence.results.filter(row => row.quote?.identityMatch).length,
    publicationApproved: false,
  };
  return { snapshot, summary, listings: review.listings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [catalogFile, evidenceFile, tapeFile, outputDir, exchangeReviewFile] = process.argv.slice(2);
  if (!outputDir?.startsWith('research/')) throw Error('CANDIDATE_REVIEW_RESEARCH_OUTPUT_REQUIRED');
  const raw = await fs.readFile(evidenceFile);
  const evidence = JSON.parse(evidenceFile.endsWith('.gz') ? gunzipSync(raw) : raw);
  const catalog = JSON.parse(await fs.readFile(catalogFile));
  const tape = JSON.parse(await fs.readFile(tapeFile));
  const exchangeReview = exchangeReviewFile ? JSON.parse(await fs.readFile(exchangeReviewFile)) : null;
  const result = await reviewCandidateSession(catalog, evidence, tape, { exchangeReview });
  result.summary.evidenceSha256 = hash(raw);
  await fs.mkdir(outputDir, { recursive: true });
  for (const key of ['snapshot', 'summary', 'listings']) await fs.writeFile(outputDir + '/' + key + '.json', JSON.stringify(result[key], null, 2) + '\n');
  console.log(JSON.stringify(result.summary));
}

export function candidateQuoteFailures(quote, share, now) {
  if (!quote || typeof quote !== 'object' || Array.isArray(quote)) return ['MISSING_QUOTE'];
  const failed = [];
  if (quote.identityMatch !== true) failed.push('IDENTITY');
  if (quote.currency !== share.currency) failed.push('CURRENCY');
  const expected = 'https://live.euronext.com/en/ajax/getDetailedQuote/' + share.isin + '-' + share.primaryMic;
  if (quote.sourceUrl !== expected) failed.push('URL');
  if (typeof quote.sourceSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(quote.sourceSha256)) failed.push('HASH');
  if (typeof quote.retrievedAt !== 'string' || !Number.isFinite(Date.parse(quote.retrievedAt))) failed.push('TIME_INVALID');
  else if (new Date(quote.retrievedAt) > now) failed.push('TIME_FUTURE');
  return failed;
}
