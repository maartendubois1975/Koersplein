import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { archiveApprovedSessions } from '../cloudflare/archive-approved-session.mjs';
import { reviewCandidateSession } from './candidate-session-review.mjs';
import { publishTestHistory } from './publish-test-history.mjs';
import { sessionCalendar } from './trading-calendar.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => fs.readFile(file).then(JSON.parse);

export async function replayCandidateAdmissionWindow(catalog, inputs, { now = new Date() } = {}) {
  const market = catalog.mic, expected = catalog.shares.length;
  const ordered = [...inputs].sort((a, b) => a.evidence.session.localeCompare(b.evidence.session));
  if (ordered.length < 2) throw Error('CANDIDATE_WINDOW_NEEDS_MULTIPLE_SESSIONS');
  const root = await fs.mkdtemp(join(tmpdir(), 'koersplein-admission-'));
  const inputDir = join(root, 'input'), dataDir = join(root, 'data'), historyDir = join(dataDir, 'history');
  const snapshotFile = join(inputDir, 'daily-session-' + market + '.json');
  const reports = [], tradedListings = new Set();

  try {
    await fs.mkdir(inputDir);
    await fs.mkdir(historyDir, { recursive: true });
    let day = ordered[0].evidence.session;
    for (const [index, { evidence, tape, exchangeReview, hashes }] of ordered.entries()) {
      if (evidence.session !== day || !sessionCalendar(market, day).open) throw Error('CANDIDATE_WINDOW_SESSION_GAP ' + day);
      const laterTradeNotices = ordered.flatMap(input => input.tape.otherSessionNotices ?? [])
        .filter(notice => notice.executionDate === evidence.session && notice.publicationDate > evidence.session);
      const { snapshot, summary, listings } = await reviewCandidateSession(catalog, evidence, tape, { now, exchangeReview, laterTradeNotices });
      const { TRADED = 0, NO_TRADES = 0, SESSION_UNVERIFIED = 0 } = snapshot.counts;
      if (TRADED + NO_TRADES + SESSION_UNVERIFIED !== expected) throw Error('CANDIDATE_WINDOW_COUNT_MISMATCH');
      for (const result of snapshot.results) if (result.status === 'TRADED') tradedListings.add(result.mic + ':' + result.isin);

      await fs.writeFile(snapshotFile, JSON.stringify(snapshot));
      const archived = await archiveApprovedSessions({ inputDir, dataDir, markets: [market], loadCatalog: async () => catalog });
      if (archived.errors.length || archived.conflicts.length ||
          archived.markets[0]?.session !== day || archived.markets[0]?.counts.TRADED !== (snapshot.counts.TRADED)) {
        throw Error('CANDIDATE_WINDOW_ARCHIVE_FAILED ' + day);
      }
      const differences = {};
      for (const listing of listings) for (const field of listing.differences) {
        differences[field] = (differences[field] ?? 0) + 1;
      }
      reports.push({ session: day, ...(laterTradeNotices.length ? { laterTradeNotices } : {}), traded: TRADED, noTrade: NO_TRADES, unverified: SESSION_UNVERIFIED,
        confirmedLastTrade: summary.lastTradeMatches, matchingVolume: summary.volumeMatches,
        distinctReferenceClose: summary.referenceCloseDifferences, tapeRows: summary.sourceRows,
        tapeObserved: summary.observed, exchangeCorroborated: summary.exchangeCorroborated?.length ?? 0,
        ambiguousLastTradeOrder: listings.filter(row => row.trades?.lastCandidatePrices.length > 1).length,
        ...(listings.some(row => row.darkExtremeMatches?.length) ? { darkExtremeCorroborated: listings.filter(row => row.darkExtremeMatches?.length)
          .map(({ isin, mic, symbol, darkExtremeMatches }) => ({ isin, mic, symbol, fields: darkExtremeMatches })) } : {}),
        rawFieldDifferences: differences, unresolved: snapshot.results.filter(row => row.status === 'SESSION_UNVERIFIED')
          .map(({ isin, mic, symbol, reasonCode }) => ({ isin, mic, symbol, reasonCode })), hashes });

      if (index === ordered.length - 1) continue;
      const next = new Date(day + 'T12:00:00Z');
      do {
        next.setUTCDate(next.getUTCDate() + 1);
        day = next.toISOString().slice(0, 10);
      } while (!sessionCalendar(market, day).open);
    }

    const outputDir = join(root, 'charts');
    const chartCounts = await publishTestHistory({
      markets: [{ ...catalog, canonicalHistoryOnly: true }], historyDir, outputDir, now,
      fetchImpl() { throw Error('CANDIDATE_WINDOW_NETWORK_FORBIDDEN'); },
    });
    if (chartCounts[market] !== tradedListings.size) throw Error('CANDIDATE_WINDOW_CHART_COUNT_MISMATCH');
    let chartPoints = 0;
    for (const key of tradedListings) chartPoints += (await read(join(outputDir, key + '.json'))).bars.length;
    if (chartPoints !== reports.reduce((sum, row) => sum + row.traded, 0)) throw Error('CANDIDATE_WINDOW_CHART_POINT_MISMATCH');
    return { schemaVersion: 1, scope: 'CANDIDATE_ADMISSION_WINDOW', market, companies: expected,
      sessions: reports, chartListings: tradedListings.size, chartPoints, publicationApproved: false };
  } finally { await fs.rm(root, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [catalogFile, ...sourceArgs] = process.argv.slice(2);
  if (!catalogFile || sourceArgs.length < 2) {
    throw Error('Usage: node scripts/history/candidate-admission-window.mjs CATALOG OFFICIAL_GZ,TAPE_JSON_OR_ZIP[,EXCHANGE_REVIEW] ...');
  }
  const catalog = await read(catalogFile);
  const inputs = await Promise.all(sourceArgs.map(async source => {
    const [officialFile, tapeFile, exchangeFile] = source.split(',');
    const [officialBytes, tapeBytes, exchangeBytes] = await Promise.all([
      fs.readFile(officialFile), fs.readFile(tapeFile), exchangeFile ? fs.readFile(exchangeFile) : null,
    ]);
    const evidence = JSON.parse(gunzipSync(officialBytes));
    const hashes = { official: sha256(officialBytes) };
    let tape;
    if (tapeFile.endsWith('.zip')) {
      const audited = await auditEuronextTapeZip(resolve(tapeFile), catalog, evidence.session);
      tape = audited.tape;
      hashes.tapeZip = sha256(tapeBytes);
      hashes.rawTapeCsv = audited.csvSha256;
      hashes.tapeAudit = sha256(JSON.stringify(tape, null, 2) + '\n');
    } else {
      tape = JSON.parse(tapeBytes);
      hashes.tapeAudit = sha256(tapeBytes);
    }
    if (exchangeBytes) hashes.exchangeReview = sha256(exchangeBytes);
    return { evidence, tape, tapeFile, exchangeReview: exchangeBytes ? JSON.parse(exchangeBytes) : null, hashes };
  }));
  for (const input of inputs) {
    if (!input.tapeFile.endsWith('.zip')) continue;
    const laterPublications = inputs.filter(later => later.evidence.session > input.evidence.session &&
      later.tapeFile.endsWith('.zip') && later.tape.otherSessionNotices?.some(notice => notice.executionDate === input.evidence.session))
      .map(later => ({ session: later.evidence.session, file: resolve(later.tapeFile) }));
    if (!laterPublications.length) continue;
    const reviewed = await auditEuronextTapeZip(resolve(input.tapeFile), catalog, input.evidence.session, { laterPublications });
    input.tape = reviewed.tape;
    input.hashes.correctionSources = reviewed.correctionSources;
    input.hashes.tapeAudit = sha256(JSON.stringify(reviewed.tape, null, 2) + '\n');
  }
  console.log(JSON.stringify(await replayCandidateAdmissionWindow(catalog, inputs), null, 2));
}
