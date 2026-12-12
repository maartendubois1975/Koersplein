import { createHash } from 'node:crypto';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { firstYearArchive } from './first-year-archive.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader } from '../history/providers/euronext-live.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

export function classify(row) {
  if (!row) return 'MISSING';
  const { volume, open, high, low, close, lastTradePrice } = row;
  if (!Number.isSafeInteger(volume) || volume < 0) return 'UNVERIFIED_VOLUME';
  if (!volume) return [open, high, low, lastTradePrice].every(v => v === null)
    ? 'ZERO_REQUIRES_DATED_PROOF' : 'ZERO_WITH_TRADE_FIELDS';
  if (![open, high, low, close].every(p => Number.isFinite(p) && p > 0)) return 'INCOMPLETE_POSITIVE';
  if ([open, close, ...(lastTradePrice === null ? [] : [lastTradePrice])].some(v => v < low || v > high)) {
    return 'RANGE_REVIEW';
  }
  return 'POSITIVE_IN_RANGE';
}

export function inspect(instrument, post, quote, table) {
  const header = parseEuronextQuoteHeader(decodeEuronextBody(quote), instrument);
  if (!header.identityMatch || header.currency !== instrument.currency || !header.valuationDate ||
      header.valuationDate < post.enddate || post.adjusted !== 'N') throw Error('REVIEW_IDENTITY_OR_BASIS');
  const rows = parseEuronextHistoryRows(decodeEuronextBody(table), { includePriceDefinitions: true });
  const index = new Map();
  if (!rows.length) throw Error('EMPTY_REVIEW');
  for (const row of rows) {
    if (row.date < post.startdate || row.date > post.enddate || index.has(row.date) ||
        !sessionCalendar(instrument.mic, row.date).open) throw Error('REVIEW_CALENDAR ' + instrument.symbol + row.date);
    index.set(row.date, classify(row));
  }
  return index;
}

async function requests() {
  const audit = await firstYearArchive('2026-12-12T17:00:00Z');
  const groups = new Map();
  for (const { isin, mic, symbol, startDate, sessions, date, reason } of [
    ...audit.listings, ...audit.markets.flatMap(m => [...m.pending, ...m.volumeReviews])
  ]) {
    const key = isin + '-' + mic;
    const currency = ['EXGM','MTAA'].includes(mic) ? 'EUR' : 'NOK';
    const group = groups.get(key) ?? { instrument: { isin, mic, symbol, currency },
      post: { adjusted: 'N', startdate: startDate ?? '2026-12-03', enddate: '2026-12-11', nbSession: '100000' },
      targets: [] };
    if (group.instrument.symbol !== symbol) throw Error('REVIEW_SYMBOL');
    group.targets.push(...(sessions ?? [{date, status: reason}]));
    groups.set(key, group);
  }
  return groups;
}

const base = 'https://live.euronext.com/en/ajax/';

// Explicit research command only. Keep original pages out of the repository.
export async function collect(dir, get = fetch) {
  if (!/^\/tmp\/koersplein-review-[a-zA-Z0-9-]+$/.test(dir)) throw Error('PRIVATE_REVIEW_DIRECTORY');
  const groups = await requests();
  await mkdir(dir, { mode: 0o700 });
  for (const [key, { post }] of groups) {
    for (const type of ['getDetailedQuote', 'getHistoricalPricePopup']) {
      const options = type === 'getDetailedQuote' ? {} : { method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: new URLSearchParams(post) };
      const response = await get(base + type + '/' + key, { ...options, redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error('EURONEXT_REVIEW_HTTP_' + response.status);
      await writeFile(join(dir, key + type), await response.text(), { flag: 'wx', mode: 0o600 });
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

export async function review(dir) {
  const groups = await requests();
  const results = [];
  for (const [key, { instrument, post, targets }] of groups) {
    const sources = [];
    async function load(type) {
      const file = join(dir, key + type);
      const raw = await readFile(file, 'utf8');
      const observedAt = (await stat(file)).mtime.toISOString();
      if (observedAt < '2026-12-12T00:00:00.000Z' || Date.parse(observedAt) > Date.now()) throw Error('OBSERVATION_TIME');
      sources.push({ url: base + type + '/' + key,
        observedAt, sha256: createHash('sha256').update(raw).digest('hex') });
      return raw;
    }
    const index = inspect(instrument, post, await load('getDetailedQuote'), await load('getHistoricalPricePopup'));
    results.push({ ...instrument, post, sources, sessions: targets.map(({date,status}) =>
      ({ date, archiveStatus: status, observation: index.get(date) ?? 'MISSING' })) });
  }
  return { retrospectiveOnly: true, publicationApproved: false, modelInput: false, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[3] === '--collect') await collect(process.argv[2]);
  console.log(JSON.stringify(await review(process.argv[2]), null, 2));
}
