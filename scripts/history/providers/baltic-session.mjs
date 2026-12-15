import {parseTrading} from './nasdaq-baltic.mjs';
export const markets = {TLN:['XTAL','Tallinn'], RIG:['XRIS','Riga'], VLN:['XLIT','Vilnius']};
export const clean = s => s.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ')
  .replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
const count = s => /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s) ? Number(s.replaceAll(',','')) : null;

export function listings(html,date) {
  const rows = [], seen = new Set();
  for (const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    if (!tr.includes('compname')) continue;
    const link = tr.match(/href="\/statistics\/en\/instrument\/([A-Z]{2}[A-Z0-9]{10})\/trading\?date=([\d-]+)"/);
    const cells = [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>clean(m[1]));
    const [mic,city] = markets[cells[13]] ?? [];
    if (!mic || !link || link[2]!==date || !cells[1] || seen.has(link[1])) throw Error('INVALID_LIST');
    seen.add(link[1]);
    rows.push({mic,city,isin:link[1],symbol:cells[1],last:cells[2],trades:count(cells[7]),volume:count(cells[8])});
  }
  if (!rows.length) throw Error('EMPTY_LIST');
  return rows;
}

export function matches(html,row,date) {
  const m = clean(html).match(/\((\d{2}\.\d{2}\.\d{4})\) (\w+) market \| (?:Regulated market|First North(?: Foreign)?) shares (\S+) \| ISIN ([A-Z0-9]+)\b/);
  return Boolean(m && m[1]===date.split('-').reverse().join('.') && m[2]===row.city &&
    m[3]===row.symbol && m[4]===row.isin);
}

export function session(html,row,date) {
  if (!matches(html,row,date)) return 'IDENTITY_OR_DATE_MISSING';
  const m = clean(html).match(/\bTrades (\S+) Volume (\S+) Turnover /);
  if (!m || row.trades===null || count(m[1])!==row.trades) return 'TRADES_UNVERIFIED';
  if (row.volume===null || count(m[2])!==row.volume) return 'VOLUME_UNVERIFIED';
  if (!row.trades && !row.volume) return 'ZERO_TRADES_REPORTED';
  if (!row.trades || !row.volume) return 'VOLUME_UNVERIFIED';
  const bar = parseTrading(html,date,row.isin);
  return bar && bar.volume===row.volume && bar.close===Number(row.last)
    ? 'LAST_AND_RANGE_CHECKED' : 'PRICE_UNVERIFIED';
}
