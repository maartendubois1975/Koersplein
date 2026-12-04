import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { archiveCandidateReviews, candidateReviewContext, completedCandidateReview, publicCandidateReview } from './archive-candidate-session-reviews.mjs';

import { archivedCandidateHistoryStatuses } from './review-candidate-refresh.mjs';

const run = promisify(execFile);
const root = await fs.mkdtemp(join(tmpdir(), 'candidate-daily-'));
const inputDir = join(root, 'input');
const expected = [{ mic: 'XMIL', session: '2026-12-01' }, { mic: 'XOSL', session: '2026-12-01' }];
const sourceCommit = 'a'.repeat(40);
try {
  await fs.mkdir(inputDir);
  for (const { mic, session } of expected) {
    const { stdout } = await run(process.execPath, ['scripts/history/refresh-candidate-admission-session.mjs',
      '--market', mic, '--session', session, '--offline', '--reuse-reviewed', '--output', join(root, 'private')]);
    const output = JSON.parse(stdout), report = output.reports[0];
    assert.equal(report.status, 'REVIEWED');
    const { catalog, catalogSha256 } = await candidateReviewContext(mic, session);
    assert.equal(report.catalogSha256, catalogSha256);
    const publicReport = publicCandidateReview({ ...report, raw: 'private raw data', rows: [{ close: 999 }] }, catalog, session, catalogSha256);
    assert(!JSON.stringify(publicReport).includes('private raw data'));
    assert.equal(publicReport.rows, undefined);
    const changed = structuredClone(report); changed.counts.TRADED++;
    assert.throws(() => publicCandidateReview(changed, catalog, session, catalogSha256), /COUNTS_INVALID/);
    assert.throws(() => publicCandidateReview(report, catalog, session, 'b'.repeat(64)), /CONTEXT_MISMATCH/);
    await fs.writeFile(join(inputDir, mic + '.json'), stdout);
  }
  const first = await archiveCandidateReviews(inputDir, expected, sourceCommit, { outputRoot: root });
  assert.equal(first.files.length, 2); assert.deepEqual(first.errors, []);
  assert.deepEqual((await archiveCandidateReviews(inputDir, expected, sourceCommit, { outputRoot: root })).files, []);
  for (const { mic, session } of expected) {
    const stored = JSON.parse(await fs.readFile(join(root, 'research/admission/daily', session, mic + '.json')));
    assert.equal(stored.review.publicationApproved, false);
    assert.equal(stored.review.counts.SESSION_UNVERIFIED, 0);
    assert.equal((await completedCandidateReview(mic, session, { root })).status, 'REVIEWED');
  }
  const enriched = JSON.parse(await fs.readFile(join(inputDir, 'XMIL.json')));
  const original = structuredClone(enriched);
  const report = enriched.reports[0];
  const { catalog, catalogSha256 } = await candidateReviewContext('XMIL', report.session);
  report.noTradeListings = catalog.shares.slice(0, report.counts.NO_TRADES).map(share => ({
    isin: share.isin, mic: share.primaryMic, symbol: share.symbol, lastTradeDate: '2026-11-27',
    quoteSha256: 'a'.repeat(64), raw: 'private quote', close: 999,
  }));
  const proof = publicCandidateReview(report, catalog, report.session, catalogSha256);
  assert.equal(proof.noTradeListings.length, report.counts.NO_TRADES);
  assert(!JSON.stringify(proof.noTradeListings).includes('private quote'));
  assert(proof.noTradeListings.every(row => !Object.hasOwn(row, 'close')));
  const duplicate = structuredClone(report);
  duplicate.noTradeListings[1] = duplicate.noTradeListings[0];
  assert.throws(() => publicCandidateReview(duplicate, catalog, report.session, catalogSha256), /NO_TRADE_IDENTITY_MISMATCH/);
  const future = structuredClone(report);
  future.noTradeListings[0].lastTradeDate = report.session;
  assert.throws(() => publicCandidateReview(future, catalog, report.session, catalogSha256), /NO_TRADE_EVIDENCE_INVALID/);
  await fs.writeFile(join(inputDir, 'XMIL.json'), JSON.stringify(enriched));
  assert.equal((await archiveCandidateReviews(inputDir, [expected[0]], sourceCommit, { outputRoot: root })).files.length, 1);
  await fs.writeFile(join(inputDir, 'XMIL.json'), JSON.stringify(original));
  assert.deepEqual((await archiveCandidateReviews(inputDir, [expected[0]], sourceCommit, { outputRoot: root })).files, []);

  const key = proof.noTradeListings[0].mic + ':' + proof.noTradeListings[0].isin;
  const context = { catalog, catalogSha256, end: report.session, now: new Date('2026-12-03T08:00:00Z'), root };
  const withoutNotice = await archivedCandidateHistoryStatuses(context);
  assert.equal(withoutNotice.listings.get(key).get(report.session).status, 'NO_TRADES');
  const lateSession = '2026-12-02';
  const notice = { ...original.reports[0], session: lateSession, otherSessionNotices: [{
    isin: proof.noTradeListings[0].isin, mic: proof.noTradeListings[0].mic, executionDate: report.session,
    publicationDate: lateSession, tradeId: '123DEF', modification: 'CANC',
  }] };
  await fs.writeFile(join(inputDir, 'XMIL.json'), JSON.stringify({ reports: [notice] }));
  assert.equal((await archiveCandidateReviews(inputDir, [{ mic: 'XMIL', session: lateSession }], sourceCommit, { outputRoot: root })).files.length, 1);
  const withNotice = await archivedCandidateHistoryStatuses(context);
  assert.equal(withNotice.listings.get(key).get(report.session).status, 'SESSION_UNVERIFIED');
  assert.equal(withNotice.evidence.find(row => row.date === lateSession).laterNotices, 1);
  await fs.writeFile(join(inputDir, 'XMIL.json'), JSON.stringify(original));
  const bad = JSON.parse(await fs.readFile(join(inputDir, 'XMIL.json')));
  bad.reports[0].catalogSha256 = 'f'.repeat(64);
  await fs.writeFile(join(inputDir, 'XMIL.json'), JSON.stringify(bad));
  await fs.rm(join(root, 'research/admission/daily'), { recursive: true });
  const partial = await archiveCandidateReviews(inputDir, expected, sourceCommit, { outputRoot: root });
  assert.equal(partial.errors.length, 1);
  assert.equal(partial.files.length, 1);
  assert(partial.files[0].endsWith('XOSL.json'));
  await fs.rm(join(inputDir, 'XOSL.json'));
  const protectedReview = await archiveCandidateReviews(inputDir, [expected[1]], sourceCommit, { outputRoot: root });
  assert.deepEqual(protectedReview.files, []);
  await fs.rm(join(root, 'research/admission/daily'), { recursive: true });
  const missing = await archiveCandidateReviews(inputDir, [expected[1]], sourceCommit, { outputRoot: root });
  assert.equal(missing.files.length, 1);
  const blocked = JSON.parse(await fs.readFile(join(root, missing.files[0])));
  assert.equal(blocked.review.status, 'BLOCKED');
  assert.equal(blocked.review.reason, 'COLLECTION_OUTPUT_MISSING');
  const invalidFile = join(root, missing.files[0]);
  await fs.writeFile(invalidFile, '{broken');
  const recovered = await archiveCandidateReviews(inputDir, [expected[1]], sourceCommit, { outputRoot: root });
  assert.equal(recovered.files.length, 1);
  assert.deepEqual(recovered.errors, []);
} finally { await fs.rm(root, { recursive: true, force: true }); }
const workflow = await fs.readFile('.github/workflows/approved-daily-session.yml', 'utf8');
const approvedJobs = workflow.slice(0, workflow.indexOf('\n  candidate-collect:'));
assert(!/needs:.*candidate-collect/.test(approvedJobs));
assert.match(workflow, /^  candidate-archive:\n    needs: \[register, candidate-collect\]$/m);
const regression = await fs.readFile('.github/workflows/approved-regression-check.yml', 'utf8');
assert(regression.includes("inputs.archived_commit && (inputs.evidence_name || 'approved-regression-evidence')"));
assert(workflow.includes('evidence_name: candidate-regression-evidence'));
assert(workflow.includes('path: ${{ runner.temp }}/candidate-reviews/${{ matrix.mic }}.json'));
assert(!workflow.includes('path: ${{ runner.temp }}/candidate-evidence'));
console.log('604 cached candidate outcomes, private-source projection, independent persistence, retry, downgrade protection and daily workflow isolation PASS');
