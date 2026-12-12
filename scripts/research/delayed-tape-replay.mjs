import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { inspect } from './euronext-session-review.mjs';

const hash = b => createHash('sha256').update(b).digest('hex');
const read = async path => JSON.parse(await readFile(path));
const session = '2026-12-11';
const key = r => (r.primaryMic ?? r.mic) + ':' + r.isin;
const fields = ['bookVolume', 'darkVolume', 'offBookVolume', 'unclassifiedVolume'];

export function compareVolume(trade, official) {
  if (!trade || trade.conflictingTradeIds?.length || !Number.isSafeInteger(official) || official <= 0 ||
      !fields.every(f => Number.isSafeInteger(trade[f]) && trade[f] >= 0) ||
      fields.reduce((sum,f) => sum + trade[f], 0) !== trade.totalVolume) throw Error('UNSAFE_COMPARISON');
  return { categories: fields.filter(f => trade[f] > 0), agrees: official === trade.totalVolume,
    bookAloneAgrees: official === trade.bookVolume };
}

export function reconcile(catalog, daily, tape, csvSha256) {
  const r = daily.review;
  if (r.provenance.tapeCsvSha256 !== csvSha256 || r.market !== catalog.mic || r.session !== session ||
      tape.session !== session || r.tapeRows !== tape.eligibleRows || r.identityChecks !== catalog.shares.length ||
      tape.otherSessionNotices.length || tape.listings.some(t => t.conflictingTradeIds?.length)) throw Error('TAPE_SCOPE');
  const trades = new Map(tape.listings.map(t => [key(t), t]));
  const exceptions = [...r.noTradeListings, ...r.unresolved];
  const index = new Map(exceptions.map(x => [key(x), x]));
  if (trades.size !== tape.listings.length || index.size !== exceptions.length ||
      new Set(catalog.shares.map(key)).size !== catalog.shares.length) throw Error('DUPLICATE_IDENTITY');
  let traded = 0, noTrade = 0;
  for (const share of catalog.shares) {
    const trade = trades.get(key(share)), exception = index.get(key(share));
    if ((trade && trade.symbol !== share.symbol) || (exception && exception.symbol !== share.symbol)) throw Error('SYMBOL');
    if (exception?.reasonCode) continue;
    if (exception) {
      if (trade || !exception.quoteSha256) throw Error('NO_TRADE_CONFLICT');
      noTrade++;
    } else {
      if (!trade?.trades || trade.totalVolume <= 0) throw Error('TRADE_MISSING');
      traded++;
    }
  }
  if (traded !== r.counts.TRADED || noTrade !== r.counts.NO_TRADES ||
      traded + noTrade + r.unresolved.length !== catalog.shares.length) throw Error('TAPE_COUNTS');
  return { traded, noTrade, unresolved: r.unresolved, sourceRows: tape.eligibleRows };
}

export async function officialRow(item, historyDir, session) {
  const { isin, mic, symbol } = item;
  const sources = await Promise.all(item.sources.map(async source => {
    const name = new URL(source.url).pathname.split('/').at(-2);
    const raw = await readFile(join(historyDir, isin + '-' + mic + name), 'utf8');
    if (hash(raw) !== source.sha256) throw Error('HISTORY_CHANGED');
    return raw;
  }));
  if (inspect(item, item.post, ...sources).get(session) !== 'POSITIVE_IN_RANGE') throw Error('HISTORY_SCOPE ' + symbol);
  const official = parseEuronextHistoryRows(decodeEuronextBody(sources[1])).find(r => r.date === session);
  return official;
}

export async function replay(dir, historyDir) {
  const previous = await read('research/admission/2026-12-12/euronext-session-review.json');
  const markets = [];
  for (const [market, { segment, catalogFile }] of Object.entries(candidateSessionMarkets)) {
    const daily = await read('research/admission/daily/' + session + '/' + market + '.json');
    const bytes = await readFile(catalogFile);
    if (hash(bytes) !== daily.catalogSha256) throw Error('CATALOG_CHANGED');
    const catalog = JSON.parse(bytes);
    const path = join(dir, segment + '.zip');
    const { tape, csvSha256 } = await auditEuronextTapeZip(path, catalog, session);
    const counts = reconcile(catalog, daily, tape, csvSha256);
    const comparisons = [];
    for (const item of previous.results.filter(i => parentMic(i.mic) === market)) {
      const { symbol, mic, isin } = item;
      const official = await officialRow(item, historyDir, session);
      const trade = tape.listings.find(t => key(t) === key(item) && t.symbol === symbol);
      comparisons.push({ symbol, mic, isin, ...compareVolume(trade, official.volume) });
    }
    markets.push({ market, ...counts, comparisons, csvSha256, zipSha256: hash(await readFile(path)),
      observedAt: (await stat(path)).mtime.toISOString(),
      url: 'https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/PREVIOUS_TRADING_DAY/' + segment });
  }
  return { session, retrospectiveOnly: true, modelInput: false, publicationApproved: false, markets };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await replay(...process.argv.slice(2)), null, 2));
}
