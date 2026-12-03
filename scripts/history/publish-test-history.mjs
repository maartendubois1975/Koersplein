import fs from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mergeChartHistoryBars, tradedHistoryRows, validateHistoryDocument } from '../../chart.js';
import { listingIdentity } from '../../daily-session-view.mjs';
import { manifestResolver } from '../../market-week-core.mjs';
import { mapConcurrent } from '../cloudflare/europe-run-policy.mjs';
import { DEVELOPMENT_BRANCH, TEST_SERVICE } from '../cloudflare/deploy-approved-test.mjs';
import { approvedCompanyUniverse, identityEventAt } from './company-register.mjs';

import { loadRetainedHistoryEvidence, retainedHistorySource } from './retained-history-review.mjs';

import {
  loadRetainedChartArchive, retainedChartDirectory, retainedChartOrigin, retainedChartReviewFile, validChartStorageId,
} from './retained-chart-archive.mjs';
const dataDir = fileURLToPath(new URL('../../data/', import.meta.url));

export async function publishTestHistory({
  markets, outputDir, historyDir = join(dataDir, 'history'), retainedReview = null, root = fileURLToPath(new URL('../../', import.meta.url)),
  fetchImpl = globalThis.fetch, now = new Date(), chartArchive = null,
}) {
  async function readPublic(path) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetchImpl(retainedChartOrigin + path, { signal: AbortSignal.timeout(25000) });
        if (response.ok) return await response.json();
        if (response.status === 404) return null;
        throw Error('HISTORY_HTTP_' + response.status);
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }

  const requested = markets.filter(market => market.mic !== 'XAMS').flatMap(market =>
    market.shares.flatMap(share => {
      const current={share,market:market.mic,currency:share.currency || market.currency || 'EUR',canonicalOnly:market.canonicalHistoryOnly,identity:listingIdentity(share,market.mic)};
      if(!share.currentListing)return [{...current,historicalOnly:Boolean(share.listingEnd)}];
      current.canonicalOnly=true;
      const previous={...share,currentListing:undefined};
      return [current,{share:previous,market:market.mic,currency:share.currency || market.currency || 'EUR',canonicalOnly:market.canonicalHistoryOnly,identity:listingIdentity(previous,market.mic),historicalOnly:true}];
    })
  );
  const retained = new Map();
  if (retainedReview) {
    if (retainedReview.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(retainedReview.evidenceSha256 ?? '') ||
        !Array.isArray(retainedReview.companies)) throw Error('INVALID_RETAINED_PUBLICATION_REVIEW');
    for (const row of retainedReview.companies) {
      if (!['RESTORED_RETAINED_TRADES', 'ALREADY_RETAINED'].includes(row.status)) continue;
      const key = retainedReview.market + ':' + row.storageKey;
      if (retained.has(key)) throw Error('DUPLICATE_RETAINED_PUBLICATION_REVIEW');
      retained.set(key, row);
    }
  }
  const sourceDocuments = requested.some(row => retained.has(row.market + ':' + row.identity.storageKey))
    ? new Map((await loadRetainedHistoryEvidence(retainedReview, root)).documents.map(source => [source.url, source]))
    : new Map();
  for (const row of requested) {
    if (!row.canonicalOnly && !retained.has(row.market + ':' + row.identity.storageKey)) {
      row.archivedChart = chartArchive?.lookup(row.share, row.identity);
    }
  }
  const needsLegacy = requested.some(row => !row.canonicalOnly &&
    !retained.has(row.market + ':' + row.identity.storageKey) && row.archivedChart === undefined);
  const manifest = needsLegacy ? await readPublic('manifest.json') : null;
  if (needsLegacy && !manifest) throw Error('PUBLIC_HISTORY_MANIFEST_MISSING');
  const resolvers = new Map();
  function getResolver(mic) {
    if (!resolvers.has(mic)) resolvers.set(mic, manifestResolver(manifest, mic));
    return resolvers.get(mic);
  }

  function listingHistory(document, isin) {
    const end = identityEventAt(isin, document.coverage.lastDate)?.effectiveDate;
    if (!end) return document;
    const bars = document.bars.filter(bar => bar.date < end);
    if (!bars.length) return null;
    return { ...document, bars, coverage: { ...document.coverage,
      firstDate: bars[0].date, lastDate: bars.at(-1).date, records: bars.length, recordCount: bars.length } };
  }

  const stagedDir = await fs.mkdtemp(outputDir + '-');
  try {
    const results = [];
    async function publishHistory({ share, market, currency, identity, canonicalOnly, archivedChart, historicalOnly = false }) {
      const { storageKey, isin, mic, symbol } = identity;
      const row = { market, storageKey, symbol, ...(historicalOnly?{historicalOnly:true}:{}) };
      const reviewed = retained.get(market + ':' + storageKey);
      const storageId = canonicalOnly || reviewed ? null : archivedChart === undefined
        ? getResolver(mic)({ ...share, ...identity }) : archivedChart?.storageId;
      if (!validChartStorageId(storageId)) {
        let local;
        try {
          local = JSON.parse(await fs.readFile(join(historyDir, storageKey + '.json'), 'utf8'));
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
          if (reviewed) throw Error('RETAINED_PUBLICATION_ARCHIVE_MISSING ' + storageKey);
          results.push({ ...row, status: 'NO_VERIFIED_MANIFEST_IDENTITY' });
          return;
        }
        validateHistoryDocument(local, identity);
        if (currency && local.instrument.currency !== currency) throw Error('LOCAL_HISTORY_CURRENCY_MISMATCH');
        if (local.coverage.lastDate > now.toISOString().slice(0, 10)) throw Error('LOCAL_HISTORY_IDENTITY_DATE_MISMATCH');
        if (reviewed) {
          const proof = local.provider?.metadata;
          const source = sourceDocuments.get(reviewed.sourceUrl);
          if (reviewed.mic !== mic || reviewed.isin !== isin || reviewed.symbol !== symbol ||
              reviewed.currency !== local.instrument.currency || local.provider?.role !== 'reviewed-retained-history' ||
              proof?.sourceSha256 !== reviewed.sourceSha256 || source?.sha256 !== reviewed.sourceSha256 ||
              proof?.sourceUrl !== reviewed.sourceUrl || proof?.evidenceSha256 !== retainedReview.evidenceSha256) {
            throw Error('RETAINED_PUBLICATION_PROOF_MISMATCH ' + storageKey);
          }
          const { checked: original } = retainedHistorySource(source, identity, currency);
          const kept = tradedHistoryRows(local.bars).bars;
          const matched = mergeChartHistoryBars(kept, original.bars);
          if (!original.bars.length || original.bars.length !== reviewed.completeOhlcv ||
              original.bars[0].date !== reviewed.firstCompleteDate || original.bars.at(-1).date !== reviewed.lastCompleteDate ||
              matched.length !== kept.length) throw Error('RETAINED_PUBLICATION_COVERAGE_MISMATCH ' + storageKey);
        }
        local = listingHistory(local, isin);
        if (!local) { results.push({ ...row, status: 'NO_OBSERVATIONS_FOR_LISTING' }); return; }
        await fs.writeFile(join(stagedDir, storageKey + '.json'), JSON.stringify(local));
        results.push({ ...row, status: 'PUBLISHED', source: reviewed ? 'REVIEWED_RETAINED_ARCHIVE' : 'CANONICAL_ARCHIVE',
          records: local.coverage.records });
        return;
      }

      let document;
      if (archivedChart) {
        document = await chartArchive.read(archivedChart);
      } else {
        try {
          document = await readPublic(encodeURIComponent(storageId).replace(/%3A/g, ':'));
        } catch (error) {
          results.push({ ...row, status: 'HISTORY_FETCH_FAILED', reason: error.message });
          return;
        }
      }
      if (!document) {
        results.push({ ...row, status: 'HISTORY_NOT_FOUND' });
        return;
      }

      try {
        document.coverage.records ??= document.coverage.recordCount;
        // Validate the original Worker identity before publishing under the approved ISIN.
        validateHistoryDocument(document, { isin: storageId, mic, symbol });
        if (currency && document.instrument.currency !== currency) throw Error('HISTORY_CURRENCY_MISMATCH');
        const lastDate = document.coverage.lastDate;
        if (lastDate > now.toISOString().slice(0, 10)) {
          throw Error('HISTORY_DATE_OUTSIDE_APPROVED_IDENTITY');
        }
      } catch (error) {
        if (archivedChart) throw error;
        results.push({ ...row, status: 'HISTORY_REJECTED', reason: error.message });
        return;
      }

      document = listingHistory(document, isin);
      if (!document) { results.push({ ...row, status: 'NO_OBSERVATIONS_FOR_LISTING' }); return; }
      document.instrument.isin = isin;
      await fs.writeFile(join(stagedDir, storageKey + '.json'), JSON.stringify(document));
      results.push({ ...row, status: 'PUBLISHED', storageId, records: document.coverage.records,
        ...(archivedChart ? { source: 'GITHUB_RETAINED_CHART' } : {}) });
    }
    const stageFailures = [];
    await mapConcurrent(requested, 8, async request => {
      try { await publishHistory(request); }
      catch (error) { stageFailures.push({ key: request.identity.storageKey, error }); }
    });
    if (stageFailures.length) throw stageFailures.sort((a, b) => a.key.localeCompare(b.key))[0].error;

    const fetchFailures = results.filter(row => row.status === 'HISTORY_FETCH_FAILED');
    if (fetchFailures.length) {
      throw Error('PUBLIC_HISTORY_FETCH_FAILED ' + JSON.stringify(fetchFailures));
    }
    const counts = Object.fromEntries(markets.filter(market => market.mic !== 'XAMS').map(({ mic }) => [
      mic, results.filter(row => row.market === mic && !row.historicalOnly && row.status === 'PUBLISHED').length,
    ]));
    if (Object.values(counts).some(count => count === 0)) throw Error('NO_VALID_PUBLIC_HISTORY_FOR_MARKET');
    await fs.writeFile(join(stagedDir, 'coverage.json'), JSON.stringify({
      workerManifestDate: manifest?.generatedAt ?? chartArchive?.generatedAt ?? null,
      counts,
      results: results.sort((a, b) => a.storageKey.localeCompare(b.storageKey)),
    }, null, 2));
    await fs.rm(outputDir, { recursive: true, force: true });
    await fs.rename(stagedDir, outputDir);
    return counts;
  } finally {
    await fs.rm(stagedDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href &&
    process.env.RENDER_SERVICE_ID === TEST_SERVICE) {
  if (process.env.RENDER_GIT_BRANCH !== DEVELOPMENT_BRANCH) throw Error('REFUSE_NON_DEVELOPMENT_TEST_HISTORY');
  const retainedReview = await fs.readFile(join(dataDir, 'retained-history-review.json'), 'utf8')
    .then(JSON.parse).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  const counts = await publishTestHistory({
    retainedReview,
    chartArchive: await loadRetainedChartArchive({
      directory: fileURLToPath(new URL('../../' + retainedChartDirectory, import.meta.url)),
      reviewFile: fileURLToPath(new URL('../../' + retainedChartReviewFile, import.meta.url)),
    }),
    markets: await approvedCompanyUniverse(),
    outputDir: join(dataDir, 'test-history'),
  });
  console.log('TEST_HISTORY_PUBLISHED', JSON.stringify(counts));
}
