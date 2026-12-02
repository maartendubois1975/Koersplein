import fs from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { decodeEuronextBody, parseEuronextHistoryRows, euronextQuoteSnapshot } from './providers/euronext-live.mjs';
import { mapConcurrent } from '../cloudflare/europe-run-policy.mjs';
import { latestClosedSession } from './trading-calendar.mjs';
import { tradedHistoryRows } from '../../chart.js';
import { validSessionDate } from '../../daily-session-view.mjs';

const [endDate, destination, limitArg = '594'] = process.argv.slice(2);
const limit = Number(limitArg);
if (!validSessionDate(endDate) || !destination || !Number.isInteger(limit) || limit < 1) {
  throw Error('Usage: node scripts/history/fetch-candidate-refresh.mjs END /outside/checkout [LIMIT]');
}
const checkout = await fs.realpath(new URL('../../', import.meta.url));
function requirePrivateOutput(directory) {
  const relativePath = relative(checkout, directory);
  if (!isAbsolute(relativePath) && relativePath !== '..' && !relativePath.startsWith('..' + sep)) {
    throw Error('CANDIDATE_EVIDENCE_DIRECTORY_MUST_BE_OUTSIDE_CHECKOUT');
  }
}
const directory = resolve(destination);
requirePrivateOutput(directory);
await fs.mkdir(directory, { recursive: true, mode: 0o700 });
const outputDir = await fs.realpath(directory);
requirePrivateOutput(outputDir);
const queue = JSON.parse(await fs.readFile('research/connection/2026-11-29/retained-refresh-queue.json'));
const items = [];
for (const market of queue.markets) {
  const file = market.market === 'milan' ? 'research/milan/2026-11-26/approved-companies.json' : market.market === 'oslo' ? 'research/oslo/2026-11-28/candidate-companies.json' : null;
  if (!file) throw Error('UNKNOWN_MARKET');
  const catalog = JSON.parse(await fs.readFile(file));
  for (const row of market.refreshQueue) {
    const s = catalog.shares.find(s => s.isin === row.isin && s.primaryMic === row.mic && s.symbol === row.symbol);
    if (!s || !validSessionDate(row.lastDate)) throw Error('QUEUE_IDENTITY_MISMATCH');
    if (row.lastDate < endDate) items.push({ ...s, mic: row.mic, startDate: row.lastDate });
  }
}
const results = [];
await mapConcurrent(items.slice(0, limit), 4, async s => {
  const { isin, mic, symbol, startDate } = s;
  const key = isin + '-' + mic;
  try {
    if (endDate > latestClosedSession(mic)) throw Error('SOURCE_SESSION_NOT_CLOSED');
    const url = 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + key;
    const [response, quote] = await Promise.all([
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest' }, body: new URLSearchParams({ adjusted: 'N', startdate: startDate, enddate: endDate, nbSession: '100000' }), signal: AbortSignal.timeout(30000) }),
      euronextQuoteSnapshot(s, AbortSignal.timeout(30000), { retainRaw: true })
    ]);
    if (!response.ok) throw Error('HTTP_' + response.status);
    if (!quote.identityMatch || quote.currency !== s.currency) throw Error('QUOTE_IDENTITY_MISMATCH');
    const raw = await response.text();
    const rows = parseEuronextHistoryRows(decodeEuronextBody(raw));
    const checked = tradedHistoryRows(rows.filter(r => r.date >= startDate && r.date <= endDate));
    if (checked.conflicts.length) throw Error('SOURCE_CONFLICT');
    const sourceSha256 = createHash('sha256').update(raw).digest('hex');
    const file = key + '.json.gz';
    await fs.writeFile(outputDir + '/' + file, gzipSync(JSON.stringify({ instrument: s, startDate, endDate, adjusted: 'N', sourceUrl: url, sourceSha256, raw, quote, rows, publicationApproved: false })), { mode: 0o600 });
    results.push({ isin, mic, symbol, startDate, endDate, file, sourceSha256, overlapDays: checked.bars.filter(b => b.date === startDate).length, newDays: checked.bars.filter(b => b.date > startDate).length, status: checked.bars.length ? 'REVIEW_REQUIRED' : 'NO_COMPLETE_BARS' });
  } catch (e) { results.push({ isin, mic, symbol, status: 'ERROR', error: e.message }); }
});
results.sort((a,b) => (a.mic+':'+a.isin).localeCompare(b.mic+':'+b.isin));
await fs.writeFile(outputDir + '/refresh-summary.json', JSON.stringify({ schemaVersion: 1, publicationApproved: false, endDate, queued: items.length, attempted: results.length, results }, null, 2));
if (results.some(r => r.status === 'ERROR')) process.exitCode = 1;
