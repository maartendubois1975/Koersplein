import { createHash } from 'node:crypto';

const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const decimal = s => {
  if (!/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s))) throw Error('ATHENS_PRICE_FORMAT');
  return Number(s);
};
const integer = s => {
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(Number(s))) throw Error('ATHENS_COUNT_FORMAT');
  return Number(s);
};
const growthWidths = [8, 15, 12, 12, 12, 16, 12, 12, 20, 8, 12, 10];

// Research only: no network requests, persistent download, publication or scheduler.
export function parseAthensDay(bytes, { mic, date } = {}) {
  if (!Buffer.isBuffer(bytes) || !validDate(date) || !['XATH', 'ENAX'].includes(mic)) throw Error('ATHENS_FILE_PARAMETERS');
  const growth = mic === 'ENAX';
  const lines = bytes.toString('latin1').split(/\r?\n/).filter(x => x.trim());
  const header = lines.shift()?.trim().replace(/\s+/g, ' ');
  const expectedHeader = growth ? 'DATE ISIN SYMBOL(GR) SYMBOL(EN) PRICE VOLUME MAX MIN TRADE VALUE TRADES OPENING % CHANGE'
    : 'SYMBOL DATE CLOSE B/S VOLUME HIGH LOW VALUE TRANS OPEN ISIN';
  if (header !== expectedHeader || !lines.length) throw Error('ATHENS_FILE_HEADER');
  const byIsin = new Map(), tickers = new Set();
  for (const line of lines) {
    let ticker, day, close, volume, high, low, trades, open, isin;
    if (growth) {
      let offset = 0;
      const fields = growthWidths.map(width => {
        const field = line.slice(offset, offset + width).trim();
        if (offset + width < line.length && line[offset + width] !== ' ') throw Error('ATHENS_GROWTH_LAYOUT');
        offset += width + 1;
        return field;
      });
      if (line.length < offset - 1 || line.slice(offset).trim()) throw Error('ATHENS_GROWTH_LAYOUT');
      let rawDay, rawClose, rawVolume, rawHigh, rawLow, rawTrades, rawOpen;
      [rawDay, isin, , ticker, rawClose, rawVolume, rawHigh, rawLow, , rawTrades, rawOpen] = fields;
      day = rawDay.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
      [close, high, low, open] = [rawClose, rawHigh, rawLow, rawOpen].map(v => integer(v) / 10000);
      [volume, trades] = [rawVolume, rawTrades].map(integer);
    } else {
      const fields = line.trim().split(/\s+/);
      if (fields.length !== 11) throw Error('ATHENS_REGULATED_LAYOUT');
      let rawDay, rawClose, rawVolume, rawHigh, rawLow, rawTrades, rawOpen;
      [ticker, rawDay, rawClose, , rawVolume, rawHigh, rawLow, , rawTrades, rawOpen, isin] = fields;
      day = rawDay.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1');
      [close, high, low, open] = [rawClose, rawHigh, rawLow, rawOpen].map(decimal);
      [volume, trades] = [rawVolume, rawTrades].map(integer);
    }
    if (day !== date) throw Error('ATHENS_FILE_DATE_MISMATCH');
    if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) || !ticker || byIsin.has(isin) || tickers.has(ticker)) throw Error('ATHENS_FILE_IDENTITY');
    tickers.add(ticker);
    const status = !volume && !trades && !open && !high && !low
      ? 'NO_EXECUTION_REPORTED'
      : volume > 0 && trades > 0 && low > 0 && high >= open && open >= low && close > 0
        ? 'EXECUTION_REPORTED'
        : 'INCOMPLETE_OR_CONFLICT';
    byIsin.set(isin, { ticker, isin, mic, date, high: high || null, low: low || null, volume, trades, close: close || null,
      open: status === 'EXECUTION_REPORTED' ? open : null, status });
  }
  return { sha256: createHash('sha256').update(bytes).digest('hex'), byIsin };
}

// Reject absent or changed identity; never stitch a different listing's prices.
export function reviewAthensDay(file, candidates, mic) {
  const result = { matched: 0, executions: 0, withoutExecution: 0, officialClose: 0, unresolved: [] };
  for (const row of candidates.filter(row => row.venue === mic)) {
    const found = file.byIsin.get(row.isin);
    if (!found || found.mic !== mic || found.ticker !== row.ticker) {
      result.unresolved.push({ ticker: row.ticker, reason: 'IDENTITY_NOT_MATCHED' });
      continue;
    }
    result.matched++;
    if (found.close !== null) result.officialClose++;
    if (found.status === 'EXECUTION_REPORTED') result.executions++;
    else if (found.status === 'NO_EXECUTION_REPORTED') result.withoutExecution++;
    if (found.status === 'INCOMPLETE_OR_CONFLICT' || found.close === null) {
      result.unresolved.push({ ticker: row.ticker, reason: 'INCOMPLETE_OR_CONFLICT' });
    }
  }
  return result;
}
