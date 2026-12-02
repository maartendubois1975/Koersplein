import fs from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { mapConcurrent } from '../cloudflare/europe-run-policy.mjs';
import { approvedCompanyUniverse } from './company-register.mjs';
import { publishTestHistory } from './publish-test-history.mjs';
import {
  chartSourceHash, loadRetainedChartArchive, readRetainedChartReview,
  retainedChartDirectory, retainedChartOrigin, retainedChartReviewFile,
} from './retained-chart-archive.mjs';

export async function verifyArchivedCharts(directory, outputDir) {
  const review = await readRetainedChartReview(retainedChartReviewFile);
  const chartArchive = await loadRetainedChartArchive({ directory, reviewFile: retainedChartReviewFile });
  if (!chartArchive) throw Error('RETAINED_CHART_ARCHIVE_MISSING');
  const retainedReview = JSON.parse(await fs.readFile('data/retained-history-review.json', 'utf8'));
  const counts = await publishTestHistory({
    markets: await approvedCompanyUniverse(), outputDir, retainedReview, chartArchive,
    fetchImpl() { throw Error('RETAINED_CHART_ARCHIVE_NETWORK_REQUIRED'); },
  });
  const coverage = JSON.parse(await fs.readFile(join(outputDir, 'coverage.json'), 'utf8'));
  const expected = new Map(review.listings.map(row => [row.storageKey, row]));
  for (const row of coverage.results) {
    if (row.source !== 'GITHUB_RETAINED_CHART') continue;
    const source = expected.get(row.storageKey);
    if (!source || row.status !== 'PUBLISHED' || row.storageId !== source.storageId || row.records !== source.records) {
      throw Error('RETAINED_CHART_PROJECTION_MISMATCH ' + row.storageKey);
    }
    expected.delete(row.storageKey);
  }
  if (expected.size) throw Error('RETAINED_CHART_PROJECTION_INCOMPLETE');
  return { counts, listings: review.listings.length, records: review.listings.reduce((n, row) => n + row.records, 0) };
}

async function downloadSource(endpoint) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(retainedChartOrigin + encodeURIComponent(endpoint).replace(/%3A/g, ':'), {
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw Error('RETAINED_CHART_HTTP_' + response.status);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 750));
    }
  }
}

async function archiveRetainedCharts(captureDir) {
  const present = await fs.stat(retainedChartDirectory).then(() => true).catch(error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
  if (present) return { status: 'ALREADY_ARCHIVED' };
  const review = await readRetainedChartReview(retainedChartReviewFile);
  const staging = await fs.mkdtemp('data/.retained-chart-stage-');
  const directory = join(staging, 'archive');
  await fs.mkdir(directory);
  try {
    const manifest = captureDir
      ? await fs.readFile(join(captureDir, 'manifest.json')) : await downloadSource('manifest.json');
    await fs.writeFile(join(directory, 'source-manifest.json.gz'), gzipSync(manifest));
    const failed = [];
    await mapConcurrent(review.listings, 12, async row => {
      try {
        const archiveFile = row.storageId + '.json.gz';
        const raw = captureDir
          ? await fs.readFile(join(captureDir, archiveFile)).then(gunzipSync)
          : await downloadSource(row.storageId);
        if (chartSourceHash(raw) !== row.sourceSha256) throw Error('RETAINED_CHART_SOURCE_CHANGED');
        await fs.writeFile(join(directory, archiveFile), gzipSync(raw));
      } catch (error) {
        failed.push({ storageKey: row.storageKey, reason: error.message });
      }
    });
    if (failed.length) throw Error('RETAINED_CHART_CAPTURE_FAILED ' + JSON.stringify(failed));
    await fs.writeFile(join(directory, 'manifest.json'), JSON.stringify({
      schemaVersion: 1, sourceManifestSha256: chartSourceHash(manifest),
    }) + '\n');
    const result = await verifyArchivedCharts(directory, join(staging, 'projection'));
    await fs.rename(directory, retainedChartDirectory);
    return { status: 'ARCHIVED', ...result };
  } finally {
    await fs.rm(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--verify') {
    const temp = await fs.mkdtemp('data/.retained-chart-verify-');
    try {
      console.log(JSON.stringify(await verifyArchivedCharts(retainedChartDirectory, join(temp, 'projection'))));
    } finally {
      await fs.rm(temp, { recursive: true, force: true });
    }
  } else {
    console.log(JSON.stringify(await archiveRetainedCharts(process.argv[2])));
  }
}
