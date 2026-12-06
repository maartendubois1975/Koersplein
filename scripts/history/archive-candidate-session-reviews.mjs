import fs from 'node:fs/promises';
import {previousCandidateSession} from './candidate-price-reference-core.mjs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { checkedForwardArchive, forwardArchiveEnabled } from './candidate-forward-archive.mjs';
import { candidateSessionMarkets } from './fetch-candidate-session-evidence.mjs';
import { validateCompanyCatalog } from './company-register.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const contracts = JSON.parse(await fs.readFile(new URL('../../data/company-register-contracts.json', import.meta.url)));
const read = async file => {
  try { return JSON.parse(await fs.readFile(file)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
};

export async function candidateReviewContext(market, session) {
  const config = candidateSessionMarkets[market];
  if (!config || !sessionCalendar(market, session).open || session > latestClosedSession(market)) throw Error('CANDIDATE_REVIEW_SESSION_INVALID');
  const bytes = await fs.readFile(config.catalogFile);
  const catalog = validateCompanyCatalog(JSON.parse(bytes), contracts.catalogPreviews[market]);
  return { catalog, catalogSha256: hash(bytes) };
}

export function publicCandidateReview(report, catalog, session, catalogSha256) {
  if (report.market !== catalog.mic || report.session !== session || report.publicationApproved !== false ||
      report.catalogSha256 !== catalogSha256 || !['REVIEWED', 'BLOCKED'].includes(report.status)) throw Error('CANDIDATE_REVIEW_CONTEXT_MISMATCH');
  const result = { market: catalog.mic, session, status: report.status, publicationApproved: false };
  if (report.status === 'BLOCKED') {
    result.reason = report.reason?.match(/^[A-Z][A-Z0-9_]+/)?.[0] ?? 'CANDIDATE_COLLECTION_FAILED';
    return result;
  }
  const fields = ['TRADED', 'NO_TRADES', 'SESSION_UNVERIFIED'];
  if (!report.counts || Object.keys(report.counts).some(key => !fields.includes(key))) throw Error('CANDIDATE_REVIEW_COUNTS_INVALID');
  result.counts = Object.fromEntries(fields.map(key => [key, report.counts[key] ?? 0]));
  if (Object.values(result.counts).some(value => !Number.isSafeInteger(value) || value < 0) ||
      Object.values(result.counts).reduce((sum, value) => sum + value, 0) !== catalog.shares.length) throw Error('CANDIDATE_REVIEW_COUNTS_INVALID');
  for (const [field, maximum] of [['identityChecks', catalog.shares.length], ['tapeRows', Number.MAX_SAFE_INTEGER]]) {
    if (!Number.isSafeInteger(report[field]) || report[field] < 0 || report[field] > maximum) throw Error('CANDIDATE_REVIEW_COUNTER_INVALID');
    result[field] = report[field];
  }
  result.provenance = {};
  for (const field of ['tapeZipSha256', 'tapeCsvSha256', 'officialSha256']) {
    if (!/^[a-f0-9]{64}$/.test(report.provenance?.[field] ?? '')) throw Error('CANDIDATE_REVIEW_HASH_REQUIRED');
    result.provenance[field] = report.provenance[field];
  }
  const rawQuotes = report.provenance.entriesWithRawQuote;
  if (!Number.isSafeInteger(rawQuotes) || rawQuotes < 0 || rawQuotes > catalog.shares.length) throw Error('CANDIDATE_REVIEW_QUOTE_COUNT_INVALID');
  result.provenance.entriesWithRawQuote = rawQuotes;
  const projections = {
    unresolved: ['isin', 'mic', 'symbol', 'reasonCode'],
    darkExtremeCorroborated: ['isin', 'mic', 'symbol', 'fields'],
    otherSessionNotices: ['isin', 'mic', 'executionDate', 'publicationDate', 'tradeId', 'modification'],
    cancelledTradeIds: ['isin', 'mic', 'tradeId'],
    tradeConflicts: ['isin', 'mic', 'symbol', 'conflictingTradeIds'],
  };
  for (const [field, allowed] of Object.entries(projections)) {
    if (report[field] !== undefined && !Array.isArray(report[field])) throw Error('CANDIDATE_REVIEW_DETAILS_INVALID');
    result[field] = (report[field] ?? []).map(row => {
      const share = catalog.shares.find(share => share.isin === row.isin && share.primaryMic === row.mic);
      if (!share || (row.symbol !== undefined && share.symbol !== row.symbol)) throw Error('CANDIDATE_REVIEW_IDENTITY_MISMATCH');
      return Object.fromEntries(allowed.filter(key => row[key] !== undefined).map(key => {
        const value = row[key];
        if (Array.isArray(value) ? value.some(item => typeof item !== 'string' || !/^[A-Za-z0-9_:.-]{1,100}$/.test(item)) :
          typeof value !== 'string' || !/^[A-Za-z0-9_:.-]{1,100}$/.test(value)) throw Error('CANDIDATE_REVIEW_DETAILS_INVALID');
        return [key, value];
      }));
    });
  }
  if (report.exchangeCorroborated !== undefined) {
    if (!Array.isArray(report.exchangeCorroborated) || report.exchangeCorroborated.some(row => !catalog.shares.some(share =>
      share.isin === row.isin && share.primaryMic === row.mic && share.symbol === row.symbol))) {
      throw Error('CANDIDATE_REVIEW_EXCHANGE_IDENTITIES_INVALID');
    }
    result.exchangeCorroborated = report.exchangeCorroborated.map(({ isin, mic, symbol }) => ({ isin, mic, symbol }));
  }
  const uncertain = new Set(result.unresolved.map(row => row.mic + ':' + row.isin));
  if (result.unresolved.length !== result.counts.SESSION_UNVERIFIED || uncertain.size !== result.unresolved.length) {
    throw Error('CANDIDATE_REVIEW_UNRESOLVED_MISMATCH');
  }
  if (report.noTradeListings !== undefined) {
    if (!Array.isArray(report.noTradeListings) || report.noTradeListings.length !== result.counts.NO_TRADES) {
      throw Error('CANDIDATE_REVIEW_NO_TRADE_COUNT_MISMATCH');
    }
    const seen = new Set();
    result.noTradeListings = report.noTradeListings.map(({ isin, mic, symbol, lastTradeDate, quoteSha256 }) => {
      const key = mic + ':' + isin;
      if (seen.has(key) || uncertain.has(key) || !catalog.shares.some(row =>
        row.isin === isin && row.primaryMic === mic && row.symbol === symbol)) throw Error('CANDIDATE_REVIEW_NO_TRADE_IDENTITY_MISMATCH');
      if (!validSessionDate(lastTradeDate) || lastTradeDate >= session || !/^[a-f0-9]{64}$/.test(quoteSha256 ?? '')) {
        throw Error('CANDIDATE_REVIEW_NO_TRADE_EVIDENCE_INVALID');
      }
      seen.add(key);
      return { isin, mic, symbol, lastTradeDate, quoteSha256 };
    }).sort((a, b) => a.isin.localeCompare(b.isin));
  }
  if(report.openingReferenceListings!==undefined){
    const allowed=['isin','mic','symbol','previousSession','sourceSha256','quoteSha256'],seen=new Set();
    if(!Array.isArray(report.openingReferenceListings))throw Error('CANDIDATE_OPENING_REFERENCE_LIST_INVALID');
    result.openingReferenceListings=report.openingReferenceListings.map(row=>{
      const old=result.noTradeListings?.find(p=>p.isin===row.isin&&p.mic===row.mic&&p.symbol===row.symbol);
      if(!old||seen.has(row.isin)||row.previousSession!==previousCandidateSession(catalog.mic,session)||
         row.quoteSha256!==old.quoteSha256||!/^[a-f0-9]{64}$/.test(row.sourceSha256??'')||Object.keys(row).some(k=>!allowed.includes(k)))throw Error('CANDIDATE_OPENING_REFERENCE_LIST_INVALID');
      seen.add(row.isin);return Object.fromEntries(allowed.map(k=>[k,row[k]]));
    });
  }
  return result;
}

export async function completedCandidateReview(market, session, { root = '.' } = {}) {
  const { catalog, catalogSha256 } = await candidateReviewContext(market, session);
  try {
    const record = await read(join(root, 'research/admission/daily', session, market + '.json'));
    if (record?.catalogSha256 === catalogSha256) {
      const review = publicCandidateReview({ ...record.review, catalogSha256 }, catalog, session, catalogSha256);
      if (review.status === 'REVIEWED' && !review.counts.SESSION_UNVERIFIED) {
        const forwardArchive = record.forwardArchive && checkedForwardArchive(record.forwardArchive, market, session, catalogSha256);
        return { ...review, catalogSha256, ...(forwardArchive ? { forwardArchive } : {}) };
      }
    }
  } catch { /* Rebuild an invalid cached summary from existing evidence or the source. */ }
  const directories = await fs.readdir(join(root, 'research/admission'));
  for (const directory of directories.filter(name => /^\d{4}-\d{2}-\d{2}$/.test(name)).sort().reverse()) {
    const stored = await read(join(root, 'research/admission', directory, 'session-capture-replay.json'));
    const legacy = stored?.reports?.find(row => row.market === market && row.session === session && row.status === 'REVIEWED');
    if (!legacy) continue;
    const review = publicCandidateReview({ ...legacy, catalogSha256 }, catalog, session, catalogSha256);
    if (!review.counts.SESSION_UNVERIFIED) return { ...review, catalogSha256 };
  }
  return null;
}

export async function archiveCandidateReviews(inputDir, expected, sourceCommit, { outputRoot = '.', requireForwardArchive = false } = {}) {
  if (!/^[a-f0-9]{40}$/.test(sourceCommit)) throw Error('CANDIDATE_SOURCE_COMMIT_REQUIRED');
  const result = { scope: 'CANDIDATE_REVIEW_ARCHIVE', files: [], errors: [] };
  for (const { mic, session } of expected) {
    try {
      const { catalog, catalogSha256 } = await candidateReviewContext(mic, session);
      const input = await read(join(inputDir, mic + '.json'));
      const report = input?.reports?.find(row => row.market === mic) ?? { market: mic, session, catalogSha256,
        status: 'BLOCKED', reason: 'COLLECTION_OUTPUT_MISSING', publicationApproved: false };
      const review = publicCandidateReview(report, catalog, session, catalogSha256);
      const path = join('research/admission/daily', session, mic + '.json');
      const file = join(outputRoot, path);
      let previousReview = null, previousArchive = null;
      try {
        const previous = await read(file);
        if (previous?.catalogSha256 === catalogSha256) {
          previousReview = publicCandidateReview({ ...previous.review, catalogSha256 }, catalog, session, catalogSha256);
          if (previous.forwardArchive) previousArchive = checkedForwardArchive(previous.forwardArchive, mic, session, catalogSha256);
        }
      } catch { /* A valid incoming summary repairs a malformed derived file. */ }
      if (report.forwardArchive && review.status !== 'REVIEWED') throw Error('CANDIDATE_FORWARD_ARCHIVE_REVIEW_REQUIRED');
      const captured = report.forwardArchive && checkedForwardArchive(report.forwardArchive, mic, session, catalogSha256);
      const forwardArchive = previousArchive ?? captured;
      if (requireForwardArchive && forwardArchiveEnabled(mic, session) && !forwardArchive) {
        result.errors.push({ market: mic, session, reason: 'CANDIDATE_FORWARD_ARCHIVE_MISSING' });
      }
      const keepReview = previousReview && (JSON.stringify(previousReview) === JSON.stringify(review) ||
          previousReview.status === 'REVIEWED' && review.status === 'BLOCKED' ||
          previousReview.noTradeListings && !review.noTradeListings ||
          previousReview.openingReferenceListings && !review.openingReferenceListings);
      if (captured && previousArchive && captured.payloadSha256 !== previousArchive.payloadSha256) {
        result.errors.push({ market: mic, session, reason: 'CANDIDATE_FORWARD_ARCHIVE_REPLAY_CHANGED' });
        continue;
      }
      if (keepReview && (!forwardArchive || previousArchive)) continue;
      const record = { schemaVersion: 1, scope: 'CANDIDATE_DAILY_REVIEW', market: mic, session,
        companies: catalog.shares.length, catalogSha256, sourceCommit, review: keepReview ? previousReview : review,
        ...(forwardArchive ? { forwardArchive } : {}) };
      await fs.mkdir(join(outputRoot, 'research/admission/daily', session), { recursive: true });
      await fs.writeFile(file + '.tmp', JSON.stringify(record, null, 2) + '\n');
      await fs.rename(file + '.tmp', file);
      result.files.push(path);
    } catch (error) { result.errors.push({ market: mic, session, reason: error.message }); }
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await archiveCandidateReviews(process.argv[2], JSON.parse(process.env.EXPECTED_CANDIDATES), process.env.CANDIDATE_SOURCE_COMMIT,
    { requireForwardArchive: process.env.REQUIRE_FORWARD_ARCHIVE === 'yes' });
  await fs.mkdir('research/output', { recursive: true });
  await fs.writeFile('research/output/candidate-archive-report.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
}
