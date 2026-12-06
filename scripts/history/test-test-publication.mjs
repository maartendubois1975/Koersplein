import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { publicationEvidence, verifyPublicationEvidence, verifyPublishedTest, verifyRenderBuildCommit } from './test-publication.mjs';
import { approvedCompanyUniverse, companyContracts } from './company-register.mjs';
import { listingIdentity } from '../../daily-session-view.mjs';

const now = new Date('2026-11-29T04:00:00Z');
const commit = '23577413f5be6ee605571237c5864cfaab838864';
const root = await fs.mkdtemp(join(os.tmpdir(), 'test-publication-'));
const dataDir = join(root, 'data');
await fs.mkdir(dataDir);
const json = async file => JSON.parse(await fs.readFile(file, 'utf8'));
// Replace a fixture in one operation so each negative case can restore it.
async function save(file, value) {
  await fs.writeFile(file + '.tmp', JSON.stringify(value, null, 2) + '\n');
  await fs.rename(file + '.tmp', file);
}
try {
  await fs.symlink(join(process.cwd(), 'research'), join(root, 'research'));
  for (const file of ['company-register-contracts.json', 'trading-calendars.json', 'instrument-events.json', 'user-calculated-display-prices.json']) {
    await fs.copyFile(join('data', file), join(dataDir, file));
  }
  await fs.mkdir(join(dataDir, 'history'));
  const catalogs = await approvedCompanyUniverse();
  for (const catalog of catalogs) {
    const archive = join('data', 'daily-sessions', catalog.mic, '2026-11-27.json');
    const saved = join(dataDir, 'daily-sessions', catalog.mic, '2026-11-27.json');
    await fs.mkdir(dirname(saved), { recursive: true });
    await fs.copyFile(archive, saved);
    await fs.copyFile(archive, join(dataDir, 'daily-session-' + catalog.mic + '.json'));
    const catalogFile = companyContracts[catalog.mic].file;
    if (!catalogFile.startsWith('../')) await fs.copyFile(join('data', catalogFile), join(dataDir, catalogFile));
    const snapshot = await json(saved);
    for (const share of catalog.shares) {
      const identity = listingIdentity(share, catalog.mic, snapshot.session);
      if (!snapshot.results.some(row => row.isin === identity.isin && row.status === 'TRADED')) continue;
      const filename = identity.storageKey + '.json';
      await fs.copyFile(join(process.cwd(), 'data/history', filename), join(dataDir, 'history', filename));
    }
  }
  const options = { dataDir, now, commit };
  const evidence = await publicationEvidence(options);
  assert.equal(evidence.status, 'READY', JSON.stringify(evidence.errors));
  assert.equal(evidence.markets.reduce((sum, market) => sum + market.companies, 0), 899);
  assert.equal(evidence.markets.reduce((sum, market) => sum + (market.counts.SESSION_UNVERIFIED || 0), 0), 4);
  assert.equal(evidence.markets.reduce((sum, market) => sum + (market.counts.NOT_LISTED || 0), 0), 2);
  await verifyPublicationEvidence(evidence, options);
  assert.match(evidence.calculatedDisplaySha256,/^[a-f0-9]{64}$/);
  const calculatedFile=join(dataDir,'user-calculated-display-prices.json');
  const calculatedOriginal=await fs.readFile(calculatedFile);
  await fs.appendFile(calculatedFile,' ');
  await assert.rejects(()=>verifyPublicationEvidence(evidence,options),/EVIDENCE_CHANGED calculatedDisplaySha256/);
  await fs.writeFile(calculatedFile,calculatedOriginal);
  await assert.rejects(() => verifyPublicationEvidence(evidence, { ...options, commit: 'a'.repeat(40) }),
    /EVIDENCE_CHANGED commit/, 'A later software revision needs its own completed validation');
  assert.equal((await publicationEvidence({ ...options, commit: 'a'.repeat(40) })).status, 'READY');
  const stale = await publicationEvidence({ ...options, now: new Date('2026-11-30T23:00:00Z') });
  assert.equal(stale.status, 'BLOCKED');
  assert(stale.errors.every(row => row.reason === 'PUBLICATION_SESSION_STALE_OR_FUTURE'));
  const pointer = join(dataDir, 'daily-session-XAMS.json');
  const archive = join(dataDir, 'daily-sessions/XAMS/2026-11-27.json');
  const original = await json(pointer);
  async function rejected(value, reason, both = true) {
    await save(pointer, value);
    if (both) await save(archive, value);
    const result = await publicationEvidence(options);
    assert.equal(result.status, 'BLOCKED');
    assert(result.errors.some(row => row.mic === 'XAMS' && row.reason.includes(reason)), JSON.stringify(result.errors));
    await save(pointer, original);
    await save(archive, original);
  }
  const badIdentity = structuredClone(original);
  badIdentity.results[0].symbol += '-changed';
  await rejected(badIdentity, 'identity mismatch');
  await rejected({ ...original, counts: { ...original.counts, TRADED: original.counts.TRADED + 1 } }, 'COUNTS_MISMATCH');
  await rejected({ ...original, generatedAt: '2026-11-30T01:00:00Z' }, 'OBSERVATION_TIME_INVALID');
  await rejected({ ...original, archiveConflicts: [{ code: 'HISTORY_CONFLICT_PRESERVED' }] }, 'ARCHIVE_CONFLICT');
  await rejected({ ...original, generatedAt: '2026-11-28T12:00:00Z' }, 'POINTER_ARCHIVE_MISMATCH', false);
  const change = structuredClone(original);
  const trade = change.results.find(row => row.status === 'TRADED');
  trade.bar.volume += 1;
  await rejected(change, 'spreken elkaar tegen');
  const validTrade = original.results.find(row => row.isin === trade.isin);
  const historyFile = join(dataDir, 'history', trade.mic + ':' + trade.isin + '.json');
  const history = await json(historyFile);
  const absent = { ...history, bars: history.bars.filter(bar => bar.date !== original.session) };
  absent.coverage = { ...history.coverage, records: absent.bars.length, recordCount: absent.bars.length,
    lastDate: absent.bars.at(-1).date };
  await save(historyFile, absent);
  assert((await publicationEvidence(options)).errors.some(row => row.reason === 'PUBLICATION_TRADE_ARCHIVE_MISSING'));
  await save(historyFile, history);
  await fs.unlink(pointer);
  assert((await publicationEvidence(options)).errors.some(row => row.mic === 'XAMS' && row.reason === 'ENOENT'));
  await save(pointer, original);
  assert(validTrade.bar.volume > 0);
  // Prices can remain valid while source bytes change after CI. The evidence must expire.
  await save(historyFile, { ...history, provider: { ...history.provider, reviewNote: 'Changed after validation' } });
  await assert.rejects(() => verifyPublicationEvidence(evidence, options), /EVIDENCE_CHANGED markets/);
  await save(historyFile, history);
  console.log('Real 899-company publication replay, six explicit unknowns, stale sessions, identities, counts, price archives and post-CI byte-change rejection PASS');

  // Validate the served commit and all five exact session responses, without a deployment.
  const live = await publicationEvidence(options);
  const liveNow = now;
  assert.equal(live.status, 'READY');
  const fetchImpl = async url => {
    const path = new URL(url).pathname.slice(1);
    let text;
    if (path === 'data/operations-status.json') text = JSON.stringify({ commit: live.commit, buildCheck: 'HISTORY_TEST_PASSED' });
    else if (path === 'data/test-publication.json') text = JSON.stringify(live);
    else text = await fs.readFile(join(dataDir, path.slice('data/'.length)), 'utf8');
    return { ok: true, text: async () => text };
  };
  assert.equal((await verifyPublishedTest(live, { fetchImpl, now: liveNow, dataDir, commit })).status, 'LIVE_VERIFIED');
  await assert.rejects(() => verifyPublishedTest(live, {
    now: liveNow, dataDir, commit, fetchImpl: async url => url.includes('operations-status')
      ? { ok: true, text: async () => JSON.stringify({ commit: 'a'.repeat(40), buildCheck: 'HISTORY_TEST_PASSED' }) }
      : fetchImpl(url),
  }), /LIVE_BUILD_MISMATCH/);
  await assert.rejects(()=>verifyPublishedTest(live,{fetchImpl:async url=>url.includes('user-calculated-display-prices.json')?{ok:true,text:async()=>'changed after CI'}:fetchImpl(url),now:liveNow,dataDir,commit}),/LIVE_CALCULATED_DISPLAY_MISMATCH/);
  console.log('Published test verification requires the validated commit, build proof and byte-exact five-market responses PASS');
  const script = join(process.cwd(), 'scripts/cloudflare/deploy-approved-test.mjs');
  const output = join(root, 'research/output');
  // The shared research fixture is read-only. Put CLI output in an independent folder.
  await fs.unlink(join(root, 'research'));
  await fs.mkdir(output, { recursive: true });
  await fs.symlink(join(process.cwd(), 'research/paris'), join(root, 'research/paris'));
  await fs.writeFile(join(output, 'test-publication-evidence.json'), JSON.stringify(evidence));
  const cli = spawnSync(process.execPath, [script], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, RENDER_API_KEY: '', TEST_BRANCH: 'main', TEST_COMMIT_SHA: commit },
  });
  assert.equal(cli.status, 1, cli.stderr);
  const cliReport = JSON.parse(cli.stdout.trim());
  assert.equal(cliReport.status, 'FAILED');
  assert(!cli.stderr.includes('unsettled top-level await'));
  console.log('Deployment CLI reports invalid publication input without circular import deadlock PASS');
} finally { await fs.rm(root, { recursive: true, force: true }); }

const pinned = 'b'.repeat(40);
const render = {
  RENDER_GIT_BRANCH: 'consolidation-20261116',
  RENDER_GIT_COMMIT: pinned,
  KOERSPLEIN_TEST_COMMIT_SHA: pinned,
};
assert.doesNotThrow(() => verifyRenderBuildCommit(pinned, render));
assert.throws(() => verifyRenderBuildCommit(pinned, { ...render, KOERSPLEIN_TEST_COMMIT_SHA: undefined }), /PIN_REQUIRED/);
assert.throws(() => verifyRenderBuildCommit('c'.repeat(40), { ...render, RENDER_GIT_COMMIT: 'c'.repeat(40) }), /COMMIT_MISMATCH/);
assert.throws(() => verifyRenderBuildCommit(pinned, { ...render, RENDER_GIT_COMMIT: undefined }), /COMMIT_MISMATCH/);
assert.throws(() => verifyRenderBuildCommit(pinned, { ...render, RENDER_GIT_BRANCH: 'main' }), /NON_DEVELOPMENT/);
console.log('Render requires the exact pinned and checked-out development commit before publishing history');
