import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { sameSourcePrice, tradedHistoryRows } from '../../chart.js';
import { validSessionDate } from '../../daily-session-view.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader } from './providers/euronext-live.mjs';
import { retainedHistorySource } from './retained-history-review.mjs';

const hash = raw => createHash('sha256').update(raw).digest('hex');
const priceFields = ['open', 'high', 'low', 'close', 'volume'];
const fields = (a, b) => priceFields.filter(key => key === 'volume' ? a[key] !== b[key] : !sameSourcePrice(a[key], b[key]));
const [inputDir, cutoff, ...symbols] = process.argv.slice(2);
if (!inputDir || !validSessionDate(cutoff) || !symbols.length ||
    symbols.some(s => !/^[A-Z0-9]{1,14}$/.test(s)) || new Set(symbols).size !== symbols.length) {
  throw Error('Usage: node scripts/history/recheck-candidate-overlap.mjs /private/input CUTOFF SYMBOL [SYMBOL...]');
}
const dir = await fs.realpath(resolve(inputDir));
const rel = relative(await fs.realpath('.'), dir);
if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep)) throw Error('PRIVATE_INPUT_OUTSIDE_CHECKOUT_REQUIRED');
const reports = await Promise.all(['milan', 'oslo'].map(async name =>
  JSON.parse(await fs.readFile('research/connection/2026-11-29/' + name + '/retained-coverage.json', 'utf8'))));
const evidence = [];
for (const symbol of symbols.sort()) {
  const identities = reports.flatMap(report => report.rows).filter(row => row.symbol === symbol);
  if (identities.length !== 1) throw Error('CANDIDATE_SYMBOL_NOT_UNIQUE ' + symbol);
  const identity = identities[0];
  const { isin, mic, sourceUrl, sourceSha256, provider, lastDate: anchorDate } = identity;
  if (anchorDate >= cutoff) throw Error('CUTOFF_MUST_FOLLOW_ANCHOR ' + symbol);
  const [raw, historical, quoteRaw] = await Promise.all(['old', 'hist', 'quote'].map(ext =>
    fs.readFile(resolve(dir, symbol + '.' + ext), 'utf8')));
  const currency = mic === 'XOSL' ? 'NOK' : 'EUR';
  const retained = retainedHistorySource({ ...identity, raw, url: sourceUrl, sha256: sourceSha256 }, identity, currency);
  const quote = parseEuronextQuoteHeader(decodeEuronextBody(quoteRaw), { ...identity, currency });
  if (!quote.identityMatch || !validSessionDate(quote.lastTradeDate) || quote.lastTradeDate > cutoff ||
      quote.valuationDate !== cutoff) throw Error('EXCHANGE_QUOTE_NOT_FOR_CUTOFF ' + symbol);
  const official = parseEuronextHistoryRows(decodeEuronextBody(historical));
  if (official.some(row => row.date > cutoff)) throw Error('EXCHANGE_ROWS_AFTER_CUTOFF ' + symbol);
  const current = tradedHistoryRows(official);
  const previous = new Map(retained.checked.bars.map(row => [row.date, row]));
  const anchor = current.bars.find(row => row.date === anchorDate);
  if (!anchor || !previous.has(anchorDate)) throw Error('ANCHOR_NOT_REPLAYABLE ' + symbol);
  const earlier = current.bars.filter(row => row.date < anchorDate && previous.has(row.date));
  const later = official.filter(row => row.date > anchorDate);
  const referenceOnly = later.filter(row => row.open === null && row.high === null && row.low === null && row.close > 0 && row.volume === 0);
  const overlappingDifferences = [...earlier, anchor].map(row => ({ date: row.date, fields: fields(row, previous.get(row.date)) }))
    .filter(row => row.fields.length);
  evidence.push({
    symbol, isin, mic, currency, cutoff, anchorDate, retainedProvider: provider, retainedSourceUrl: sourceUrl, retainedSha256: sourceSha256,
    officialHistoryUrl: 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + isin + '-' + mic,
    officialHistorySha256: hash(historical),
    officialQuoteUrl: 'https://live.euronext.com/en/ajax/getDetailedQuote/' + isin + '-' + mic, officialQuoteSha256: hash(quoteRaw),
    exchangeLastTradeDate: quote.lastTradeDate, exchangeValuationDate: quote.valuationDate, currentTradingState: quote.tradingState,
    earlierComparableSessions: earlier.length, overlappingDifferences, conflictingSourceDates: current.conflicts.map(row => row.date),
    laterCompleteTradeRows: current.bars.filter(row => row.date > anchorDate).length,
    laterReferenceOnlyRows: referenceOnly.length,
    ...(referenceOnly.length ? { firstReferenceOnly: referenceOnly.map(r => r.date).sort()[0],
      lastReferenceOnly: referenceOnly.map(r => r.date).sort().at(-1) } : {}),
    decision: overlappingDifferences.length || current.conflicts.length ? 'HOLD_SOURCE_CONFLICT'
      : referenceOnly.length ? 'REFERENCE_ROWS_NOT_INDEPENDENT_SESSION_PROOF' : 'NO_OVERLAP_CONFLICT_IN_PROBE',
  });
}
console.log(JSON.stringify({ schemaVersion: 1, scope: 'CANDIDATE_DIRECT_OVERLAP_RECHECK', publicationApproved: false, evidence }, null, 2));
