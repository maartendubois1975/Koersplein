import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { decodeEuronextBody, parseEuronextHistoryRows, corroboratedEuronextNoTrade, parseEuronextQuoteHeader } from './providers/euronext-live.mjs';
import { tradedHistoryRows } from '../../chart.js';
import { sessionCalendar, latestClosedSession } from './trading-calendar.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';
import { historyCoverage } from './history-coverage.mjs';

export const candidateListingHistoryDir = 'research/connection/2026-11-29/listing-history';
const hash = value => createHash('sha256').update(value).digest('hex');
export async function loadCandidateListingBoundaries(root = '.') {
  const contracts = JSON.parse(await fs.readFile(root + '/data/company-register-contracts.json'));
  const proof = contracts.candidateListingHistory;
  if (!proof || proof.file !== candidateListingHistoryDir + '/boundaries.json') throw Error('LISTING_BOUNDARY_REVIEW_REQUIRED');
  const raw = await fs.readFile(root + '/' + proof.file);
  if (hash(raw) !== proof.sha256) throw Error('LISTING_BOUNDARY_REVIEW_CHANGED');
  const document = JSON.parse(raw);
  if (document.schemaVersion !== 1 || document.publicationApproved !== false || document.events.length !== proof.expectedCount) throw Error('LISTING_BOUNDARY_REVIEW_INVALID');
  return document;
}
export function reviewListingHistory(share, source, event, { now = new Date() } = {}) {
  const mic = share.primaryMic || share.mic;
  if (source.instrument.isin !== share.isin || source.instrument.mic !== mic ||
      source.instrument.symbol !== share.symbol || source.instrument.currency !== share.currency ||
      event.isin !== share.isin || event.mic !== mic || event.symbol !== share.symbol) throw Error('LISTING_HISTORY_IDENTITY_MISMATCH');
  if (!['NEW_LISTING', 'NEW_PARENT', 'SEGMENT_TRANSFER', 'SPLIT', 'REVERSE_SPLIT'].includes(event.type) ||
      event.scope !== 'CURRENT_LISTING_IDENTITY' || event.requiresPredecessorHistory !== (event.type !== 'NEW_LISTING') ||
      !validSessionDate(event.startDate) || !/^https:\/\//.test(event.sourceUrl) ||
      !/^[a-f0-9]{64}$/.test(event.sourceSha256)) throw Error('UNVERIFIED_LISTING_BOUNDARY');
  if (source.adjusted !== 'N' || !validSessionDate(source.startDate) || !validSessionDate(source.endDate) ||
      source.startDate > event.startDate || source.endDate < event.startDate ||
      source.endDate > latestClosedSession(mic, now) || !Number.isFinite(Date.parse(source.observedAt)) ||
      new Date(source.observedAt) > now) throw Error('LISTING_HISTORY_WINDOW_MISMATCH');
  if (source.sourceUrl !== 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + share.isin + '-' + mic ||
      hash(source.raw) !== source.sourceSha256) throw Error('LISTING_HISTORY_SOURCE_CHANGED');
  if (!source.quote?.identityMatch || source.quote.currency !== share.currency ||
      !Number.isFinite(Date.parse(source.quote.retrievedAt)) || new Date(source.quote.retrievedAt) > now ||
      !/^[a-f0-9]{64}$/.test(source.quote.sourceSha256 || '') ||
      source.quote.sourceUrl !== 'https://live.euronext.com/en/ajax/getDetailedQuote/' + share.isin + '-' + mic) {
    throw Error('LISTING_HISTORY_QUOTE_MISMATCH');
  }
  if (typeof source.quote.raw !== 'string' || hash(source.quote.raw) !== source.quote.sourceSha256) throw Error('LISTING_HISTORY_QUOTE_BYTES_CHANGED');
  const quoteProjection = parseEuronextQuoteHeader(decodeEuronextBody(source.quote.raw), { ...share, mic });
  for (const [key, value] of Object.entries(quoteProjection)) {
    if (JSON.stringify(source.quote[key]) !== JSON.stringify(value)) throw Error('LISTING_HISTORY_QUOTE_PROJECTION_CHANGED');
  }
  const parsed = parseEuronextHistoryRows(decodeEuronextBody(source.raw));
  if (JSON.stringify(parsed) !== JSON.stringify(source.rows)) throw Error('LISTING_HISTORY_PROJECTION_CHANGED');
  const outsideIdentity = parsed.filter(bar => bar.date < event.startDate || bar.date > source.endDate);
  const withinIdentity = parsed.filter(bar => bar.date >= event.startDate && bar.date <= source.endDate);
  const checked = tradedHistoryRows(withinIdentity);
  if (checked.conflicts.length) throw Error('LISTING_HISTORY_CONFLICT');
  const bars = checked.bars;
  for (const bar of bars) if (!sessionCalendar(mic, bar.date).open) throw Error('LISTING_HISTORY_CLOSED_SESSION');
  const sessions = [];
  for (let date = event.startDate; date <= source.endDate;) {
    if (sessionCalendar(mic, date).open) sessions.push(date);
    const next = new Date(date + 'T12:00:00Z'); next.setUTCDate(next.getUTCDate() + 1); date = next.toISOString().slice(0, 10);
  }
  const noTradeProofs = withinIdentity.filter(row => corroboratedEuronextNoTrade(source.quote, row, row.date, source.quote.retrievedAt));
  const statuses = new Map(noTradeProofs.map(row => [row.date, { status: 'NO_TRADES' }]));
  const assessed = historyCoverage({ archive: { rows: bars }, identity: { isin: share.isin, mic, symbol: share.symbol },
    statuses, sessions, start: event.startDate, cutoff: source.endDate });
  return {
    symbol: share.symbol, isin: share.isin, mic, currency: share.currency, startDate: event.startDate,
    eventType: event.type, requiresPredecessorHistory: event.requiresPredecessorHistory,
    sourceUrl: source.sourceUrl, sourceSha256: source.sourceSha256, boundarySourceUrl: event.sourceUrl,
    boundarySourceSha256: event.sourceSha256, quoteSha256: source.quote.sourceSha256, bars, outsideIdentity,
    incompleteDates: withinIdentity.filter(row => !bars.some(bar => bar.date === row.date)).map(row => row.date),
    noTradeDates: assessed.noTrades, missingSessions: assessed.missing, coverage: assessed.coverage,
    currentWindowCovered: assessed.coverage.coveredSessions === sessions.length && sessions.length > 0,
    issuerLifetimeComplete: false, publicationApproved: false,
  };
}

export async function buildCandidateListingHistory({ root = '.', now = new Date() } = {}) {
  const base = root + '/' + candidateListingHistoryDir;
  const boundaries = await loadCandidateListingBoundaries(root);
  const catalogs = await Promise.all(['research/milan/2026-11-26/approved-companies.json',
    'research/oslo/2026-11-28/candidate-companies.json'].map(file => fs.readFile(root + '/' + file).then(JSON.parse)));
  const results = [];
  const identities = new Set();
  for (const event of boundaries.events) {
    const key = event.mic + ':' + event.isin;
    if (identities.has(key)) throw Error('DUPLICATE_LISTING_BOUNDARY'); identities.add(key);
    const share = catalogs.flatMap(c => c.shares).find(s => s.isin === event.isin && s.primaryMic === event.mic);
    if (!share) throw Error('LISTING_BOUNDARY_OUTSIDE_CATALOG');
    const primary = gunzipSync(await fs.readFile(base + '/' + event.sourceFile));
    if (hash(primary) !== event.sourceSha256) throw Error('LISTING_BOUNDARY_SOURCE_CHANGED');
    const source = JSON.parse(gunzipSync(await fs.readFile(base + '/' + event.isin + '-' + event.mic + '.json.gz')));
    results.push(reviewListingHistory(share, source, event, { now }));
  }
  return { schemaVersion: 1, scope: 'CANDIDATE_LISTING_HISTORY_REVIEW', publicationApproved: false,
    companies: results.length, completeDays: results.reduce((n, r) => n + r.bars.length, 0),
    quarantinedRows: results.reduce((n, r) => n + r.outsideIdentity.length, 0),
    currentWindowsCovered: results.filter(r => r.currentWindowCovered).length,
    requiresPredecessorHistory: results.filter(r => r.requiresPredecessorHistory).length, results };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await buildCandidateListingHistory();
  await fs.writeFile(candidateListingHistoryDir + '/review.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ...report, results: report.results.map(({ bars, outsideIdentity, ...r }) => ({ ...r, bars: bars.length, outsideIdentity: outsideIdentity.length })) }));
}
