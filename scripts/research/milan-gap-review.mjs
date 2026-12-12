import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader } from '../history/providers/euronext-live.mjs';
import { firstYearArchive } from './first-year-archive.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const startdate = '2026-10-09', enddate = '2026-12-11';

export function classifyGap(rows, date) {
  const matches = rows.filter(row => row.date === date);
  if (matches.length > 1) throw Error('DUPLICATE_GAP_DATE');
  if (!matches.length) return 'MISSING_ROW';
  const row = matches[0];
  if (row.open === null && row.high === null && row.low === null &&
      row.lastTradePrice === null && row.close > 0) {
    if (row.volume === 0) return 'ZERO_VOLUME_REQUIRES_DATED_PROOF';
    if (row.volume > 0) return 'VOLUME_WITHOUT_OPEN_REQUIRES_TAPE';
  }
  return 'RECONCILIATION_REQUIRED';
}

export async function checkMilanGaps(get = fetch) {
  const audit = await firstYearArchive('2026-12-12T06:00:00Z');
  const orange = audit.listings.find(r => r.symbol === 'OMG');
  const idntt = audit.markets.find(m => m.market === 'XMIL').pending.find(r => r.symbol === 'IDNTT');
  const results = [];
  for (const [listing, dates] of [[idntt, [idntt.date]],
    [orange, orange.sessions.filter(r => r.status === 'EVIDENCE_REQUIRED').map(r => r.date)]]) {
    const { isin, mic, symbol } = listing;
    const key = isin + '-' + mic;
    const prefix = 'https://live.euronext.com/en/ajax/';
    const quoteUrl = prefix + 'getDetailedQuote/' + key;
    const historyUrl = prefix + 'getHistoricalPricePopup/' + key;
    const post = { adjusted: 'N', startdate, enddate, nbSession: '100000' };
    const read = async (url, options = {}) => {
      const response = await get(url, { ...options, signal: AbortSignal.timeout(20000), redirect: 'error' });
      if (!response.ok) throw Error('MILAN_HTTP_' + response.status);
      return response.text();
    };
    const quote = await read(quoteUrl);
    const header = parseEuronextQuoteHeader(decodeEuronextBody(quote), { isin, mic, currency: 'EUR' });
    if (!header.identityMatch || header.currency !== 'EUR' || !header.valuationDate || header.valuationDate < enddate) throw Error('MILAN_QUOTE_SCOPE');
    const history = await read(historyUrl, { method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' },
      body: new URLSearchParams(post) });
    const rows = parseEuronextHistoryRows(decodeEuronextBody(history), { includePriceDefinitions: true });
    if (!rows.length || rows.some(r => r.date < startdate || r.date > enddate)) throw Error('MILAN_HISTORY_SCOPE');
    results.push({ isin, mic, symbol, quoteUrl, historyUrl, post, observedAt: new Date().toISOString(),
      quoteSha256: hash(quote), historySha256: hash(history), lastTradeDate: header.lastTradeDate,
      sessions: dates.map(date => ({ date, status: classifyGap(rows, date) })) });
  }
  return { scope: 'MILAN_HISTORICAL_GAP_DIAGNOSTIC', publicationApproved: false, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await checkMilanGaps(), null, 2));
}
