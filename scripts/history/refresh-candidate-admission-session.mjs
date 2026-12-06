import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';
import { forwardArchiveEnabled, forwardSession, sealForwardArchive } from './candidate-forward-archive.mjs';
import { completedCandidateReview } from './archive-candidate-session-reviews.mjs';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';
import { candidateSessionMarkets, fetchCandidateSessionEvidence } from './fetch-candidate-session-evidence.mjs';
import { reviewCandidateSession } from './candidate-session-review.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => fs.readFile(file).catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});

function requireOutsideCheckout(checkout, directory) {
  const child = relative(checkout, directory);
  if (!isAbsolute(child) && child !== '..' && !child.startsWith('..' + sep)) {
    throw Error('CANDIDATE_EVIDENCE_DIRECTORY_MUST_BE_OUTSIDE_CHECKOUT');
  }
}

async function saveNew(file, bytes) {
  const scratch = await fs.mkdtemp(file + '.tmp-');
  try {
    const temp = join(scratch, 'evidence');
    await fs.writeFile(temp, bytes, { mode: 0o600 });
    await fs.link(temp, file);
  } finally { await fs.rm(scratch, { recursive: true, force: true }); }
}

function localDay(timeZone, now) {
  const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now).map(p => [p.type, p.value]));
  return [values.year, values.month, values.day].join('-');
}

async function refreshMarket(market, config, options, evidenceRoot, checkout, catalogSha256) {
  const now = new Date();
  const latest = latestClosedSession(market, now);
  const session = options.session ?? latest;
  const calendar = sessionCalendar(market, session);
  if (!calendar.open || session > latest) throw Error('CANDIDATE_SESSION_NOT_CLOSED');
  if (session !== latest && !options.offline) throw Error('CANDIDATE_OLDER_SESSION_REQUIRES_SAVED_TAPE');

  const catalog = JSON.parse(await fs.readFile(config.catalogFile));
  const folder = join(evidenceRoot, session, market);
  await fs.mkdir(folder, { recursive: true, mode: 0o700 });
  requireOutsideCheckout(checkout, await fs.realpath(folder));
  const tapeFile = join(folder, 'trade.zip'), officialFile = join(folder, 'official.json.gz');
  const mode = session === localDay(calendar.timezone, now) ? 'CURRENT_TRADING_DAY' : 'PREVIOUS_TRADING_DAY';
  const tapeUrl = 'https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/' + mode + '/' + config.segment;

  const savedTape = await read(tapeFile);
  if (!savedTape && options.offline) throw Error('CANDIDATE_SAVED_TAPE_MISSING ' + session);
  const tapeScratch = savedTape ? null : await fs.mkdtemp(join(folder, '.capture-'));
  let tapeBytes = savedTape, csvSha256, tape;
  try {
    let tapePath = tapeFile;
    if (!savedTape) {
      const response = await fetch(tapeUrl, { signal: AbortSignal.timeout(75000) });
      if (!response.ok) throw Error('CANDIDATE_TAPE_HTTP_' + response.status);
      tapeBytes = Buffer.from(await response.arrayBuffer());
      if (!tapeBytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) throw Error('CANDIDATE_TAPE_ZIP_REQUIRED');
      tapePath = join(tapeScratch, 'trade.zip');
      await fs.writeFile(tapePath, tapeBytes, { mode: 0o600 });
    }
    ({ tape, csvSha256 } = await auditEuronextTapeZip(tapePath, catalog, session));
    if (!savedTape) await saveNew(tapeFile, tapeBytes);
  } finally { if (tapeScratch) await fs.rm(tapeScratch, { recursive: true, force: true }); }

  let officialBytes = await read(officialFile);
  if (!officialBytes) {
    if (options.offline) throw Error('CANDIDATE_SAVED_OFFICIAL_SOURCE_MISSING ' + session);
    const evidence = await fetchCandidateSessionEvidence(catalog, session, { retainQuote: true });
    officialBytes = gzipSync(JSON.stringify(evidence));
    await saveNew(officialFile, officialBytes);
  }
  let evidence = JSON.parse(gunzipSync(officialBytes));
  const exchangeReview = options['exchange-review']
    ? JSON.parse(await fs.readFile(options['exchange-review'])) : null;
  const review = input => reviewCandidateSession(catalog, input, tape, { now: new Date(), exchangeReview });
  let reviewed = await review(evidence);

  // A fresh official day row can reconcile with the same tape after a
  // source update. Retry only mismatches and keep both captures for replay.
  const retryIsins = new Set(reviewed.snapshot.results
    .filter(row => ['CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED', 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED'].includes(row.reasonCode))
    .slice(0, 12).map(row => row.isin));
  if (retryIsins.size && !exchangeReview) {
    const retryFile = join(folder, 'official-retry.json.gz');
    let retryBytes = await read(retryFile);
    if (!retryBytes && !options.offline) {
      const shares = catalog.shares.filter(share => retryIsins.has(share.isin));
      const retry = await fetchCandidateSessionEvidence({ ...catalog, shares }, session, { retainQuote: true });
      retryBytes = gzipSync(JSON.stringify(retry));
      await saveNew(retryFile, retryBytes);
    }
    if (retryBytes) {
      const retry = JSON.parse(gunzipSync(retryBytes));
      if (retry.market !== market || retry.session !== session || retry.results.length !== retryIsins.size ||
          new Set(retry.results.map(row => row.isin)).size !== retryIsins.size ||
          retry.results.some(row => !retryIsins.has(row.isin))) throw Error('CANDIDATE_RETRY_CONTEXT_MISMATCH');
      const replacements = new Map(retry.results.filter(row => !row.error && row.quote?.identityMatch)
        .map(row => [row.isin, row]));
      const amended = rows => ({
        ...evidence, observedAt: retry.observedAt,
        results: evidence.results.map(row => rows.get(row.isin) ?? row),
      });
      const second = await review(amended(replacements));
      const recovered = new Map(second.snapshot.results.filter(row => row.status === 'TRADED' && replacements.has(row.isin))
        .map(row => [row.isin, replacements.get(row.isin)]));
      if (recovered.size) {
        evidence = amended(recovered);
        officialBytes = gzipSync(JSON.stringify(evidence));
        reviewed = await review(evidence);
      }
    }
  }
  const { summary, snapshot, listings } = reviewed;
  const provenance = { tapeZipSha256: digest(tapeBytes), tapeCsvSha256: csvSha256, officialSha256: digest(officialBytes),
    entriesWithRawQuote: evidence.results.filter(row => typeof row.quote?.raw === 'string').length };
  const forwardPayload = options['forward-archive'] && forwardArchiveEnabled(market, session)
    ? await forwardSession(catalog, snapshot, evidence, provenance) : null;
  const forwardArchive = forwardPayload ? sealForwardArchive(forwardPayload, catalogSha256) : null;
  return { market, session, status: 'REVIEWED', counts: snapshot.counts, tapeRows: summary.sourceRows,
    identityChecks: summary.identitiesVerified,
    ...(exchangeReview ? { exchangeCorroborated: exchangeReview.listings.map(({ isin, mic, symbol }) => ({ isin, mic, symbol })) } : {}),
    darkExtremeCorroborated: listings.filter(row => row.darkExtremeMatches?.length)
      .map(({ isin, mic, symbol, darkExtremeMatches }) => ({ isin, mic, symbol, fields: darkExtremeMatches })),
    otherSessionNotices: tape.otherSessionNotices,
    cancelledTradeIds: tape.cancelledTradeIds,
    tradeConflicts: tape.listings.filter(row => row.conflictingTradeIds?.length)
      .map(({ isin, mic, symbol, conflictingTradeIds }) => ({ isin, mic, symbol, conflictingTradeIds })),
    ...(forwardPayload ? {openingReferenceListings:forwardPayload.rows.filter(row=>row.openType==='PREVIOUS_OFFICIAL_CLOSE_REFERENCE')
      .map(({isin,mic,symbol,previousSession,sourceSha256})=>({isin,mic,symbol,previousSession,sourceSha256,quoteSha256:evidence.results.find(r=>r.isin===isin).quote.sourceSha256}))} : {}),
    noTradeListings: snapshot.results.filter(row => row.status === 'NO_TRADES')
      .map(({ isin, mic, symbol, evidence }) => ({ isin, mic, symbol,
        lastTradeDate: evidence.lastTradeDate, quoteSha256: evidence.quoteSha256 })),
    unresolved: snapshot.results.filter(row => row.status === 'SESSION_UNVERIFIED')
      .map(({ isin, mic, symbol, reasonCode }) => ({ isin, mic, symbol, reasonCode })), publicationApproved: false, provenance, ...(forwardArchive ? { forwardArchive } : {}) };
}

const { values } = parseArgs({ options: {
  output: { type: 'string' }, 'exchange-review': { type: 'string' }, session: { type: 'string' }, market: { type: 'string' }, offline: { type: 'boolean' }, 'reuse-reviewed': { type: 'boolean' }, 'forward-archive': { type: 'boolean' },
} });
if (values['exchange-review'] && (values.market !== 'XMIL' || !values.offline || values['reuse-reviewed'])) {
  throw Error('CANDIDATE_EXCHANGE_REVIEW_REQUIRES_MILAN_OFFLINE_REPLAY');
}
if (!values.output || (values.session && !validSessionDate(values.session)) ||
    (values.market && !Object.hasOwn(candidateSessionMarkets, values.market))) {
  throw Error('Usage: node scripts/history/refresh-candidate-admission-session.mjs --output /outside/checkout [--session YYYY-MM-DD] [--market XMIL|XOSL] [--offline]');
}
const checkout = await fs.realpath(new URL('../../', import.meta.url));
const destination = resolve(values.output);
requireOutsideCheckout(checkout, destination);
await fs.mkdir(destination, { recursive: true, mode: 0o700 });
const evidenceRoot = await fs.realpath(destination);
requireOutsideCheckout(checkout, evidenceRoot);
const reports = [];
for (const [market, config] of Object.entries(candidateSessionMarkets)) {
  if (values.market && values.market !== market) continue;
  const session = values.session ?? latestClosedSession(market);
  const catalogSha256 = digest(await fs.readFile(config.catalogFile));
  try {
    const reused = values['reuse-reviewed'] ? await completedCandidateReview(market, session) : null;
    const needsArchive = values['forward-archive'] && forwardArchiveEnabled(market, session) && !reused?.forwardArchive;
    const canReuse = reused && !needsArchive && (values.offline || reused.noTradeListings ||
      session !== latestClosedSession(market));
    const report = canReuse ? reused : await refreshMarket(market, config, values, evidenceRoot, checkout, catalogSha256);
    reports.push({ ...report, catalogSha256 });
  } catch (error) { reports.push({ market, session, catalogSha256, status: 'BLOCKED', reason: error.message, publicationApproved: false }); }
}
console.log(JSON.stringify({ scope: 'CANDIDATE_SESSION_RESEARCH', reports }, null, 2));
if (reports.some(report => report.status === 'BLOCKED')) process.exitCode = 1;
