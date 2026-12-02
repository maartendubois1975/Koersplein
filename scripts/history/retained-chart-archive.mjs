import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { manifestResolver } from '../../market-week-core.mjs';

export const retainedChartOrigin = 'https://koersplein.maarten-dubois1975.workers.dev/api/history/';
export const retainedChartDirectory = 'data/retained-chart-archive';
export const retainedChartReviewFile = 'research/admission/2026-12-02/retained-chart-archive.json';
export const chartSourceHash = bytes => createHash('sha256').update(bytes).digest('hex');
export const validChartStorageId = id => typeof id === 'string' && /^[A-Z0-9][A-Z0-9:-]{2,31}$/.test(id);

export async function readRetainedChartReview(file) {
  const review = JSON.parse(await fs.readFile(file, 'utf8'));
  if (review.schemaVersion !== 1 || review.scope !== 'EXISTING_APPROVED_TEST_CHARTS' ||
      !/^[a-f0-9]{40}$/.test(review.liveCommit ?? '') || !Array.isArray(review.listings) ||
      !Array.isArray(review.unmapped) || !review.listings.length ||
      new Set([...review.listings.map(row => row.storageKey), ...review.unmapped]).size !==
        review.listings.length + review.unmapped.length ||
      review.listings.some(row => !validChartStorageId(row.storageKey) || !validChartStorageId(row.storageId) ||
        !/^[a-f0-9]{64}$/.test(row.sourceSha256 ?? '') || !Number.isSafeInteger(row.records) || row.records < 1) ||
      new Set(review.listings.map(row => row.storageId)).size !== review.listings.length ||
      review.unmapped.some(key => !validChartStorageId(key))) throw Error('RETAINED_CHART_REVIEW_INVALID');
  return review;
}

export async function loadRetainedChartArchive({ directory, reviewFile }) {
  // The manifest is written last when staging the complete archive. A checkout
  // with only the review still uses the established online publication route.
  const manifest = await fs.readFile(join(directory, 'manifest.json'), 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!manifest) return null;
  const review = await readRetainedChartReview(reviewFile);
  if (manifest.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(manifest.sourceManifestSha256 ?? '')) {
    throw Error('RETAINED_CHART_MANIFEST_INVALID');
  }
  const rawManifest = await fs.readFile(join(directory, 'source-manifest.json.gz')).then(gunzipSync);
  if (chartSourceHash(rawManifest) !== manifest.sourceManifestSha256) throw Error('RETAINED_CHART_MANIFEST_CHANGED');
  const sourceManifest = JSON.parse(rawManifest);
  const listings = new Map(review.listings.map(row => [row.storageKey, row]));
  const unmapped = new Set(review.unmapped);
  const resolvers = new Map();
  return {
    generatedAt: sourceManifest.generatedAt ?? null,
    lookup(share, identity) {
      const row = listings.get(identity.storageKey);
      if (!row && !unmapped.has(identity.storageKey)) return undefined;
      if (!resolvers.has(identity.mic)) resolvers.set(identity.mic, manifestResolver(sourceManifest, identity.mic));
      const match = resolvers.get(identity.mic)({ ...share, ...identity });
      if (match !== (row?.storageId ?? null)) throw Error('RETAINED_CHART_IDENTITY_MISMATCH ' + identity.storageKey);
      return row ?? null;
    },
    async read(row) {
      const raw = await fs.readFile(join(directory, row.storageId + '.json.gz')).then(gunzipSync);
      if (chartSourceHash(raw) !== row.sourceSha256) throw Error('RETAINED_CHART_SOURCE_CHANGED ' + row.storageKey);
      const document = JSON.parse(raw);
      if ((document.coverage?.records ?? document.coverage?.recordCount) !== row.records) {
        throw Error('RETAINED_CHART_COVERAGE_CHANGED ' + row.storageKey);
      }
      return document;
    },
  };
}
