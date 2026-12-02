import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { archiveCandidateReviews, candidateReviewContext, completedCandidateReview, publicCandidateReview } from './archive-candidate-session-reviews.mjs';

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
assert(workflow.includes('needs: [register, candidate-collect, deploy-test]'));
assert(workflow.includes('evidence_name: candidate-regression-evidence'));
assert(workflow.includes('path: ${{ runner.temp }}/candidate-reviews/${{ matrix.mic }}.json'));
assert(!workflow.includes('path: ${{ runner.temp }}/candidate-evidence'));
console.log('604 cached candidate outcomes, private-source projection, independent persistence, retry, downgrade protection and daily workflow isolation PASS');
