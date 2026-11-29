import fs from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { decodeEuronextBody, parseEuronextHistoryRows, euronextQuoteSnapshot } from './providers/euronext-live.mjs';
import { mapConcurrent } from '../cloudflare/europe-run-policy.mjs';
import { latestClosedSession } from './trading-calendar.mjs';
import { tradedHistoryRows } from '../../chart.js';
import { validSessionDate } from '../../daily-session-view.mjs';

const [endDate, outputDir, limitArg = '594'] = process.argv.slice(2);
const limit = Number(limitArg);
if (!validSessionDate(endDate) || !/^research\/[a-zA-Z0-9/_-]+$/.test(outputDir || '') || !Number.isInteger(limit) || limit < 1) throw Error('Usage: node scripts/history/fetch-candidate-refresh.mjs END research/OUTPUT [LIMIT]');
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
await fs.mkdir(outputDir, { recursive: true });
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
    await fs.writeFile(outputDir + '/' + file, gzipSync(JSON.stringify({ instrument: s, startDate, endDate, adjusted: 'N', sourceUrl: url, sourceSha256, raw, quote, rows, publicationApproved: false })));
    results.push({ isin, mic, symbol, startDate, endDate, file, sourceSha256, overlapDays: checked.bars.filter(b => b.date === startDate).length, newDays: checked.bars.filter(b => b.date > startDate).length, status: checked.bars.length ? 'REVIEW_REQUIRED' : 'NO_COMPLETE_BARS' });
  } catch (e) { results.push({ isin, mic, symbol, status: 'ERROR', error: e.message }); }
});
results.sort((a,b) => (a.mic+':'+a.isin).localeCompare(b.mic+':'+b.isin));
await fs.writeFile(outputDir + '/refresh-summary.json', JSON.stringify({ schemaVersion: 1, publicationApproved: false, endDate, queued: items.length, attempted: results.length, results }, null, 2));
if (results.some(r => r.status === 'ERROR')) process.exitCode = 1;
