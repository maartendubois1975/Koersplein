import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { tradedHistoryRows } from '../../chart.js';
import { decodeEuronextBody, parseEuronextQuoteHeader, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';
import { firstYearArchive } from './first-year-archive.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');

// Diagnostic only. A matching exchange row still needs independent tape review.
export async function inspectDefinition(request, get = fetch) {
  const { mic, isin, date, post, quoteUrl, historyUrl } = request;
  const currency = { EXGM: 'EUR', MTAA: 'EUR', XOSL: 'NOK', MERK: 'NOK', XOAS: 'NOK' }[mic];
  const prefix = 'https://live.euronext.com/en/ajax/';
  const key = isin + '-' + mic;
  if (!currency || !/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) || post.adjusted !== 'N' ||
      post.startdate !== date || post.enddate !== date ||
      quoteUrl !== prefix + 'getDetailedQuote/' + key || historyUrl !== prefix + 'getHistoricalPricePopup/' + key) {
    throw Error('INVALID_TRADE_REQUEST');
  }
  const result = { request, publicationApproved: false, tradeDefinitionResolved: false, volumeVerified: false };
  const options = () => ({ redirect: 'error', signal: AbortSignal.timeout(15000) });
  const blocked = reason => ({ ...result, status: 'BLOCKED', reason });
  try {
    const response = await get(historyUrl, { ...options(), method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: new URLSearchParams(post) });
    if (!response.ok) return blocked('HISTORY_HTTP_' + response.status);
    const history = await response.text();
    result.historySha256 = hash(history);
    const rows = parseEuronextHistoryRows(decodeEuronextBody(history), { includePriceDefinitions: true });
    if (rows.length !== 1 || rows[0].date !== date || !(rows[0].volume > 0) ||
        tradedHistoryRows(rows).bars.length !== 1) return blocked('SESSION_OR_BAR');
    const quote = await get(quoteUrl, options());
    if (!quote.ok) return blocked('QUOTE_HTTP_' + quote.status);
    const raw = await quote.text();
    result.quoteSha256 = hash(raw);
    const header = parseEuronextQuoteHeader(decodeEuronextBody(raw), { isin, mic, currency });
    if (!header.identityMatch || header.currency !== currency) return blocked('IDENTITY');
    const row = rows[0];
    return { ...result, status: 'TAPE_REVIEW_REQUIRED',
      lastVersusClose: !(row.lastTradePrice > 0) ? 'UNKNOWN' : row.lastTradePrice === row.close ? 'EQUAL' : 'DIFFERENT' };
  } catch (error) {
    return blocked(error.name === 'TimeoutError' ? 'TIMEOUT' : 'TRANSPORT_OR_PARSE');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { markets } = await firstYearArchive(process.argv[2]);
  for (const request of markets.flatMap(m => m.requests)) {
    const result = await inspectDefinition(request);
    console.log(JSON.stringify({ observedAt: new Date().toISOString(), ...result }));
    if (result.status === 'BLOCKED') process.exitCode = 1;
  }
}
