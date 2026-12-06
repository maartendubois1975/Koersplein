import fs from 'node:fs/promises';
import {previousCandidateSession} from './candidate-price-reference-core.mjs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { validSessionDate } from '../../daily-session-view.mjs';
import { mapConcurrent } from '../cloudflare/europe-run-policy.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import { decodeEuronextBody, euronextQuoteSnapshot, parseEuronextHistoryRows } from './providers/euronext-live.mjs';

import { candidateCollectionMarkets } from './europe-admission.mjs';

export const candidateSessionMarkets = candidateCollectionMarkets();

export async function fetchCandidateSessionEvidence(catalog, session, { retainQuote = false } = {}) {
  const market = catalog.mic;
  if (!sessionCalendar(market, session).open || session > latestClosedSession(market)) throw Error('CANDIDATE_SESSION_NOT_CLOSED');
  const start = previousCandidateSession(market, session);
  const results = [];
  await mapConcurrent(catalog.shares, 6, async share => {
    const instrument = { ...share, mic: share.primaryMic };
    const sourceUrl = 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + share.isin + '-' + share.primaryMic;
    try {
      const [response, quote] = await Promise.all([
        fetch(sourceUrl, { method: 'POST', headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest',
        }, body: new URLSearchParams({ adjusted: 'N', startdate: start, enddate: session, nbSession: '100000' }),
        signal: AbortSignal.timeout(25000) }),
        euronextQuoteSnapshot(instrument, AbortSignal.timeout(25000), { retainRaw: retainQuote }),
      ]);
      if (!response.ok) throw Error('HTTP_' + response.status);
      const raw = await response.text();
      const rows = parseEuronextHistoryRows(decodeEuronextBody(raw), { includePriceDefinitions: true });
      results.push({ ...instrument, sourceUrl, raw, sourceSha256: createHash('sha256').update(raw).digest('hex'), quote, rows });
    } catch (error) {
      results.push({ ...instrument, error: error.message });
    }
  });
  return { market, session, observedAt: new Date().toISOString(), results: results.sort((a, b) => a.isin.localeCompare(b.isin)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [session, outputDir] = process.argv.slice(2);
  if (!validSessionDate(session) || !outputDir?.startsWith('research/')) {
    throw Error('Usage: node scripts/history/fetch-candidate-session-evidence.mjs YYYY-MM-DD research/OUTPUT');
  }
  await fs.mkdir(outputDir, { recursive: true });
  for (const [mic, { catalogFile }] of Object.entries(candidateSessionMarkets)) {
    const result = await fetchCandidateSessionEvidence(JSON.parse(await fs.readFile(catalogFile)), session);
    await fs.writeFile(join(outputDir, mic + '-official.json.gz'), gzipSync(JSON.stringify(result)));
    console.log('finished', mic, result.results.length, 'errors', result.results.filter(row => row.error).length,
      'identity', result.results.filter(row => row.quote?.identityMatch).length);
  }
}
