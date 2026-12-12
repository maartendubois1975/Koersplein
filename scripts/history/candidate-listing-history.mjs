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
export async function candidateRetirements(catalog, root = '.') {
  if (catalog.mic === 'XOSL') {
    const contracts = JSON.parse(await fs.readFile(root + '/data/company-register-contracts.json'));
    return Promise.all([contracts.candidateOsloDelisting, contracts.candidateHydrogenProDelisting].map(async ({file,sha256}) => {
    const raw = await fs.readFile(root + '/' + file);
    if (hash(raw) !== sha256) throw Error('CANDIDATE_RETIREMENT_PROOF_CHANGED');
    const event = JSON.parse(raw);
    if (event.scope !== 'CANDIDATE_LISTING_RETIREMENT' || event.market !== catalog.mic ||
        event.publicationApproved !== false || !validSessionDate(event.effectiveDate) ||
        !validSessionDate(event.lastTradingDate) || !validSessionDate(event.issuedDate) ||
        event.issuedDate > event.lastTradingDate || event.lastTradingDate >= event.effectiveDate ||
        !['XOAS','XOSL'].includes(event.mic) || !/^(?:OSL_[0-9]{8}_[0-9]+_EUR|[0-9]+)$/.test(event.noticeId) ||
        !['https://live.euronext.com','https://newsweb.oslobors.no'].includes(new URL(event.sourceUrl).origin) ||
        !catalog.shares.some(row => row.isin === event.isin && row.primaryMic === event.mic && row.symbol === event.symbol)) {
      throw Error('CANDIDATE_RETIREMENT_INVALID');
    }
    return { ...event, sourceSha256: sha256 };
    }));
  }
  if (catalog.mic !== 'XMIL') return [];
  const contracts = JSON.parse(await fs.readFile(root + '/data/company-register-contracts.json'));
  const { file, sha256 } = contracts.candidateRetirement;
  const raw = await fs.readFile(root + '/' + file);
  if (hash(raw) !== sha256) throw Error('CANDIDATE_RETIREMENT_PROOF_CHANGED');
  const event = JSON.parse(raw);
  if (event.scope !== 'CANDIDATE_LISTING_RETIREMENT' || event.market !== catalog.mic ||
      event.publicationApproved !== false || !validSessionDate(event.effectiveDate) ||
      !catalog.shares.some(row => row.isin === event.isin && row.primaryMic === event.mic && row.symbol === event.symbol) ||
      !catalog.shares.some(row => row.isin === event.successorIsin && row.primaryMic === event.mic) ||
      event.isin === event.successorIsin || !/^[a-f0-9]{64}$/.test(event.sourceSha256)) throw Error('CANDIDATE_RETIREMENT_INVALID');
  return [event];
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

export async function buildCandidateListingHistory({ root = '.', now = new Date(), includeSourceTiming = false } = {}) {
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
    const reviewed = reviewListingHistory(share, source, event, { now });
    results.push(includeSourceTiming ? { ...reviewed, observedAt: source.observedAt } : reviewed);
  }
  return { schemaVersion: 1, scope: 'CANDIDATE_LISTING_HISTORY_REVIEW', publicationApproved: false,
    companies: results.length, completeDays: results.reduce((n, r) => n + r.bars.length, 0),
    quarantinedRows: results.reduce((n, r) => n + r.outsideIdentity.length, 0),
    currentWindowsCovered: results.filter(r => r.currentWindowCovered).length,
    requiresPredecessorHistory: results.filter(r => r.requiresPredecessorHistory).length, results };
}

// Replay retained responses as evidence leads. A current quote or an endpoint
// that spills into the successor's period cannot establish predecessor prices.
export async function auditCandidatePredecessors({ root = '.' } = {}) {
  const base = root + '/' + candidateListingHistoryDir;
  const { events } = await loadCandidateListingBoundaries(root);
  const review = JSON.parse(await fs.readFile(base + '/predecessors.json'));
  const predecessors = review.predecessors;
  const pending = events.filter(event => event.requiresPredecessorHistory);
  if (review.schemaVersion !== 1 || review.publicationApproved !== false ||
      predecessors.length !== pending.length ||
      new Set(predecessors.map(record => record.symbol)).size !== pending.length) {
    throw Error('INVALID_PREDECESSOR_REVIEW');
  }
  return Promise.all(predecessors.map(async record => {
    const event = pending.find(item => item.symbol === record.symbol);
    if (!event || !validSessionDate(record.firstListing) || !validSessionDate(record.startDate) ||
        record.firstListing > record.startDate || record.startDate >= event.startDate ||
        (event.predecessor && (event.predecessor.isin !== record.isin || event.predecessor.mic !== record.mic))) {
      throw Error('INVALID_PREDECESSOR_BOUNDARY ' + record.symbol);
    }
    const previousKey = record.isin + '-' + record.mic;
    const currentKey = event.isin + '-' + event.mic;
    const key = record.retainedProbe;
    if (key !== previousKey && key !== currentKey) throw Error('INVALID_PREDECESSOR_PROBE ' + record.symbol);
    const source = JSON.parse(gunzipSync(await fs.readFile(base + '/' + key + '.json.gz')));
    const { instrument, quote } = source;
    if (instrument.isin + '-' + instrument.mic !== key || instrument.symbol !== event.symbol ||
        source.adjusted !== 'N' || source.sourceSha256 !== record.sourceSha256 ||
        hash(source.raw) !== record.sourceSha256 ||
        source.sourceUrl !== 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + key) {
      throw Error('PREDECESSOR_SOURCE_CHANGED ' + record.symbol);
    }
    const rows = parseEuronextHistoryRows(decodeEuronextBody(source.raw));
    if (JSON.stringify(rows) !== JSON.stringify(source.rows)) throw Error('PREDECESSOR_PROJECTION_CHANGED ' + record.symbol);
    const before = rows.filter(bar => bar.date < record.startDate);
    const within = rows.filter(bar => bar.date >= record.startDate && bar.date < event.startDate);
    const after = rows.length - before.length - within.length;
    const checked = tradedHistoryRows(within);
    const terminal = record.terminalSessionCorroboration;
    if (terminal) {
      const bar = checked.bars.at(-1);
      const fields = ['open', 'high', 'low', 'close'];
      if (terminal.kind === 'PRIMARY_VENUE' || Object.hasOwn(terminal.values, 'volume')) fields.push('volume');
      if (!bar || terminal.date !== bar.date || !['PRIMARY_VENUE', 'SECONDARY_WITHOUT_MIC'].includes(terminal.kind) ||
          (terminal.kind === 'PRIMARY_VENUE' && terminal.mic !== record.mic) ||
          !/^https:\/\//.test(terminal.sourceUrl) ||
          !fields.every(field => Number.isFinite(terminal.values[field]) && terminal.values[field] === bar[field])) {
        throw Error('PREDECESSOR_TERMINAL_SESSION_MISMATCH ' + record.symbol);
      }
    }
    return {
      symbol: record.symbol,
      firstListing: record.firstListing,
      predecessorKey: previousKey,
      currentKey,
      startDate: record.startDate,
      endExclusive: event.startDate,
      probeKey: key,
      candidateDays: checked.bars.length,
      firstCandidateDay: checked.bars[0]?.date ?? null,
      lastCandidateDay: checked.bars.at(-1)?.date ?? null,
      conflicts: checked.conflicts.length,
      rowsBeforePredecessor: before.length,
      rowsInSuccessorPeriod: after,
      quoteMatchesProbe: quote?.identityMatch === true,
      // Every retained probe is still insufficient for price admission.
      admittedDays: 0,
      ...(terminal ? { terminalSessionCorroboration: terminal } : {}),
    };
  }));
}

export async function auditOrangeMediaGaps({ root = '.', now = new Date() } = {}) {
  const review = JSON.parse(await fs.readFile(root + '/' + candidateListingHistoryDir + '/omg-missing-session-review.json'));
  const { results } = await buildCandidateListingHistory({ root, now });
  const result = results.find(row => row.isin === review.isin && row.mic === review.mic);
  const corroborated = review.secondaryVolumeNotReported;
  if (review.scope !== 'CANDIDATE_GAP_CORROBORATION' || review.publicationApproved !== false ||
      result?.symbol !== 'OMG' || result.sourceSha256 !== review.officialSourceSha256 ||
      new Set(corroborated).size !== corroborated.length ||
      corroborated.some(date => !result.missingSessions.includes(date) || !result.incompleteDates.includes(date))) {
    throw Error('ORANGE_MEDIA_GAP_REVIEW_MISMATCH');
  }
  return { symbol: result.symbol, missingSessions: result.missingSessions,
    reportedWithoutVolumeByComparisonSource: corroborated, confirmedNoTradeDates: result.noTradeDates,
    publicationApproved: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--predecessors')) {
    console.log(JSON.stringify(await auditCandidatePredecessors(), null, 2));
  } else if (process.argv.includes('--orange-media-gaps')) {
    console.log(JSON.stringify(await auditOrangeMediaGaps(), null, 2));
  } else {
    const report = await buildCandidateListingHistory();
    await fs.writeFile(candidateListingHistoryDir + '/review.json', JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ ...report, results: report.results.map(({ bars, outsideIdentity, ...r }) => ({ ...r, bars: bars.length, outsideIdentity: outsideIdentity.length })) }));
  }
}
