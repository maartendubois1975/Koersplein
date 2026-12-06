import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { approvedCompanyUniverse, companyContracts } from './company-register.mjs';
import { latestClosedSession } from './trading-calendar.mjs';
import { validateSnapshot } from '../cloudflare/archive-approved-session.mjs';
import { listingIdentity } from '../../daily-session-view.mjs';
import { mergeChartHistoryBars, validateHistoryDocument } from '../../chart.js';
export const TEST_SERVICE = 'srv-dajuqaek1f9s739gu8kg';
export const DEVELOPMENT_BRANCH = 'consolidation-20261116';
export const TEST_URL = 'https://koersplein-test.onrender.com';
export const TEST_COMMIT_PIN = 'KOERSPLEIN_TEST_COMMIT_SHA';

export function verifyRenderBuildCommit(commit, env = process.env) {
  if (env.RENDER_GIT_BRANCH !== DEVELOPMENT_BRANCH) throw Error('REFUSE_NON_DEVELOPMENT_TEST_BUILD');
  const expected = env[TEST_COMMIT_PIN];
  if (!/^[a-f0-9]{40}$/.test(expected || '')) throw Error('PUBLICATION_RENDER_COMMIT_PIN_REQUIRED');
  if (expected !== commit || env.RENDER_GIT_COMMIT !== commit) throw Error('PUBLICATION_BUILD_COMMIT_MISMATCH');
}

const hash = value => createHash('sha256').update(value).digest('hex');
async function read(file) {
  const raw = await fs.readFile(file);
  return { raw, document: JSON.parse(raw) };
}

export async function publicationEvidence({
  dataDir = 'data', now = new Date(), commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
} = {}) {
  if (!/^[a-f0-9]{40}$/.test(commit) || !Number.isFinite(now.getTime())) throw Error('INVALID_PUBLICATION_CONTEXT');
  const markets = [], errors = [];
  const catalogs = await approvedCompanyUniverse();
  for (const catalog of catalogs) {
    const mic = catalog.mic;
    try {
      const expectedSession = latestClosedSession(mic, now);
      const published = await read(join(dataDir, 'daily-session-' + mic + '.json'));
      const snapshot = validateSnapshot(published.document, catalog, mic);
      if (snapshot.session !== expectedSession) throw Error('PUBLICATION_SESSION_STALE_OR_FUTURE');
      const archived = await read(join(dataDir, 'daily-sessions', mic, expectedSession + '.json'));
      validateSnapshot(archived.document, catalog, mic);
      if (!isDeepStrictEqual(snapshot, archived.document)) throw Error('PUBLICATION_POINTER_ARCHIVE_MISMATCH');
      if (!Number.isFinite(Date.parse(snapshot.generatedAt)) || new Date(snapshot.generatedAt) > now) {
        throw Error('PUBLICATION_OBSERVATION_TIME_INVALID');
      }
      if (snapshot.archiveConflicts?.length) throw Error('PUBLICATION_ARCHIVE_CONFLICT');
      const counts = {}, historyHashes = [];
      const rows = new Map(snapshot.results.map(row => [row.isin, row]));
      for (const share of catalog.shares) {
        const identity = listingIdentity(share, mic, expectedSession);
        const row = rows.get(identity.isin);
        counts[row.status] = (counts[row.status] ?? 0) + 1;
        if (row.status === 'MARKET_CLOSED') throw Error('PUBLICATION_CLOSED_STATUS_ON_OPEN_SESSION');
        if (row.status !== 'TRADED') continue;
        const file = await read(join(dataDir, 'history', identity.storageKey + '.json'));
        if (file.document.instrument?.currency !== (share.currency || catalog.currency || 'EUR')) {
          throw Error('PUBLICATION_HISTORY_CURRENCY_MISMATCH');
        }
        const bars = validateHistoryDocument(file.document, identity);
        const stored = bars.find(bar => bar.date === expectedSession);
        if (!stored) throw Error('PUBLICATION_TRADE_ARCHIVE_MISSING');
        mergeChartHistoryBars([stored], [row.bar]);
        historyHashes.push(identity.storageKey + ':' + hash(file.raw));
      }
      if (!isDeepStrictEqual(snapshot.counts, counts)) throw Error('PUBLICATION_COUNTS_MISMATCH');
      if (!(counts.TRADED || counts.NO_TRADES)) throw Error('PUBLICATION_NO_CONFIRMED_EVIDENCE');
      const catalogRaw = await fs.readFile(join(dataDir, companyContracts[mic].file));
      markets.push({
        mic, session: expectedSession, companies: catalog.shares.length, counts,
        catalogSha256: hash(catalogRaw), snapshotSha256: hash(published.raw), archiveSha256: hash(archived.raw),
        tradedHistorySha256: hash(historyHashes.sort().join('\n')),
      });
    } catch (error) { errors.push({ mic, reason: error.code || error.message }); }
  }
  const openingReferenceBytes = await fs.readFile(join(dataDir, 'approved-opening-reference-reviews.json'))
    .catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  const calculatedDisplayBytes = await fs.readFile(join(dataDir, 'user-calculated-display-prices.json'))
    .catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  return {
    schemaVersion: 1, status: errors.length ? 'BLOCKED' : 'READY',
    scope: 'TEST_PUBLICATION_ONLY', branch: DEVELOPMENT_BRANCH, commit, verifiedAt: now.toISOString(),
    contractsSha256: hash(await fs.readFile(join(dataDir, 'company-register-contracts.json'))),
    calendarsSha256: hash(await fs.readFile(join(dataDir, 'trading-calendars.json'))),
    eventsSha256: hash(await fs.readFile(join(dataDir, 'instrument-events.json'))),
    ...(openingReferenceBytes ? { openingReferencesSha256: hash(openingReferenceBytes) } : {}),
    ...(calculatedDisplayBytes ? { calculatedDisplaySha256: hash(calculatedDisplayBytes) } : {}),
    markets, errors,
  };
}

export async function verifyPublicationEvidence(evidence, options = {}) {
  if (evidence?.schemaVersion !== 1 || evidence.status !== 'READY' ||
      evidence.scope !== 'TEST_PUBLICATION_ONLY' || evidence.branch !== DEVELOPMENT_BRANCH ||
      evidence.errors?.length !== 0 || !Number.isFinite(Date.parse(evidence.verifiedAt)) ||
      new Date(evidence.verifiedAt) > (options.now ?? new Date())) throw Error('PUBLICATION_EVIDENCE_INVALID');
  const current = await publicationEvidence(options);
  if (current.status !== 'READY') throw Error('PUBLICATION_DATA_NOT_READY ' + JSON.stringify(current.errors));
  for (const field of ['commit', 'contractsSha256', 'calendarsSha256', 'eventsSha256', 'openingReferencesSha256', 'calculatedDisplaySha256', 'markets']) {
    if (!isDeepStrictEqual(evidence[field], current[field])) throw Error('PUBLICATION_EVIDENCE_CHANGED ' + field);
  }
  return current;
}

export async function verifyPublishedTest(evidence, { fetchImpl = globalThis.fetch, now = new Date(), dataDir = 'data', commit } = {}) {
  await verifyPublicationEvidence(evidence, { commit, now, dataDir });
  async function remote(file) {
    const response = await fetchImpl(TEST_URL + '/' + file + '?commit=' + evidence.commit, {
      cache: 'no-store', signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw Error('PUBLICATION_LIVE_HTTP_' + response.status);
    return response.text();
  }
  const status = JSON.parse(await remote('data/operations-status.json'));
  if (status.commit !== evidence.commit || status.buildCheck !== 'HISTORY_TEST_PASSED') throw Error('PUBLICATION_LIVE_BUILD_MISMATCH');
  const built = JSON.parse(await remote('data/test-publication.json'));
  // Build time may differ. All input bytes and the source commit must match CI.
  for (const field of ['commit', 'contractsSha256', 'calendarsSha256', 'eventsSha256', 'openingReferencesSha256', 'calculatedDisplaySha256', 'markets']) {
    if (!isDeepStrictEqual(built[field], evidence[field])) throw Error('PUBLICATION_LIVE_EVIDENCE_MISMATCH ' + field);
  }
  if (built.status !== 'READY') throw Error('PUBLICATION_LIVE_DATA_NOT_READY');
  if (evidence.openingReferencesSha256 &&
      hash(await remote('data/approved-opening-reference-reviews.json')) !== evidence.openingReferencesSha256) {
    throw Error('PUBLICATION_LIVE_OPENING_REFERENCE_MISMATCH');
  }
  if(evidence.calculatedDisplaySha256 && hash(await remote('data/user-calculated-display-prices.json'))!==evidence.calculatedDisplaySha256)throw Error('PUBLICATION_LIVE_CALCULATED_DISPLAY_MISMATCH');
  for (const market of evidence.markets) {
    if (hash(await remote('data/daily-session-' + market.mic + '.json')) !== market.snapshotSha256) {
      throw Error('PUBLICATION_LIVE_SESSION_MISMATCH ' + market.mic);
    }
  }
  return { status: 'LIVE_VERIFIED', commit: evidence.commit, markets: evidence.markets.length, url: TEST_URL };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const renderBuild = process.argv.includes('--render-build');
  if (renderBuild && process.env.RENDER_SERVICE_ID !== TEST_SERVICE) process.exit(0);
  const input = process.argv.indexOf('--verify');
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (renderBuild) verifyRenderBuildCommit(commit);
  else if (process.env.RENDER_GIT_COMMIT && process.env.RENDER_GIT_COMMIT !== commit) throw Error('PUBLICATION_BUILD_COMMIT_MISMATCH');
  const evidence = input === -1 ? await publicationEvidence({ commit }) :
    await read(process.argv[input + 1]).then(({ document }) => verifyPublicationEvidence(document, { commit }));
  const output = process.argv.find(arg => arg.startsWith('--output='))?.slice('--output='.length);
  if (output) {
    await fs.mkdir(join(output, '..'), { recursive: true });
    await fs.writeFile(output + '.tmp', JSON.stringify(evidence, null, 2) + '\n');
    await fs.rename(output + '.tmp', output);
  }
  console.log('TEST_PUBLICATION_EVIDENCE ' + JSON.stringify(evidence));
  if (process.argv.includes('--require-ready') && evidence.status !== 'READY') process.exitCode = 1;
}
