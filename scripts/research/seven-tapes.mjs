import { listingIdentity } from '../../daily-session-view.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { csvRow, readTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { loadCompanyCatalog } from '../history/company-register.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { sessionCalendar, latestClosedSession } from '../history/trading-calendar.mjs';

export const markets = { XAMS:'AMS', XBRU:'BRU', XDUB:'DUB', XLIS:'LIS', XPAR:'PAR', XMIL:'MIL', XOSL:'OSL' };
const fields = ('TradingDateTime PublicationDateTime MifidInstrumentID Venue TradeUniqueIdentifier MifidPrice MifidQuantity MifidPriceNotation MifidCurrency MmtMarketMechanism MmtModificationIndicator MmtNegotiationIndicator MmtBenchMarkIndicator MmtContributionToPrice MmtContingentTransactionIndicator').split(' ');
const stamp = /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{6}Z$/;
const decimal = x => /^\d+(\.\d+)?$/.test(x) && Number.isFinite(+x) && +x > 0;
const key = (mic, isin) => mic + ':' + isin;

// Keep prices in memory only. First and last eligible book prints are diagnostics.
export function compare(lines, market, session, shares, results = [], details = false) {
  if (!Object.hasOwn(markets,market) || !sessionCalendar(market,session).open ||
      session > latestClosedSession(market)) throw Error('NOT_CLOSED');
  const listings = new Map(shares.map(s => [listingIdentity(s,market,session).storageKey,
    { currency:s.currency || 'EUR', prints:0 }]));
  if (!shares.length || listings.size !== shares.length) throw Error('REGISTER');
  const header = csvRow((lines[1] || '').trim());
  const indices = fields.map(f => header.indexOf(f));
  if (indices.includes(-1) || new Set(header).size !== header.length) throw Error('SCHEMA');
  const ids = new Map();
  let earlier = 0, matched = 0;
  for (const line of lines.slice(2)) {
    if (!line.trim()) continue;
    const cells = csvRow(line);
    if (cells.length !== header.length) throw Error('WIDTH');
    const [time,pub,isin,mic,id,price,qty,unit,currency,mechanism,mod,...flags] = indices.map(i => cells[i]);
    if (!stamp.test(time) || !stamp.test(pub) || !pub.startsWith(session+'T') || time > pub) throw Error('DATE');
    if (!time.startsWith(session+'T')) { earlier++; continue; }
    const item = listings.get(key(mic,isin));
    if (!item) continue;
    matched++;
    const token = key(mic,id);
    if (ids.has(token)) {
      ids.get(token).review = item.review = true;
      continue;
    }
    ids.set(token,item);
    if (!id || mod !== '-' || unit !== 'MONE' || currency !== item.currency ||
        !decimal(price) || !decimal(qty) || !Number.isSafeInteger(+qty)) {
      item.review = true;
      continue;
    }
    if (mechanism !== '1' || flags.some(f => f !== '-')) continue;
    item.prints++;
    for (const side of ['first','last']) {
      const prev = item[side];
      if (!prev || (side === 'first' ? time < prev.time : time > prev.time))
        item[side] = {time,price:+price};
      else if (time === prev.time && prev.price !== +price) prev.ambiguous = true;
    }
  }
  if (!matched) throw Error('NO_MATCH');
  const reference = new Map(results.map(r => [key(r.mic,r.isin),r]));
  const counts = { exceptions:[], pairs:0, review:0, noEligiblePrint:0, agree:0, differ:0, noReference:0 };
  const coverage=[];
  for (const [k,item] of listings) {
    let status='NO_ELIGIBLE_PRINT';
    if (item.review || item.first?.ambiguous || item.last?.ambiguous) { status='REVIEW_PRINTS'; counts.review++; counts.exceptions.push({listing:k,reason:'REVIEW_PRINTS'}); }
    else if (!item.prints) counts.noEligiblePrint++;
    else {
      status='NO_REFERENCE';
      counts.pairs++;
      const r = reference.get(k);
      if (r?.status !== 'TRADED' || r.bar?.date !== session) counts.noReference++;
      else if (item.first.price === r.bar.open && item.last.price === r.bar.close) { status='MATCH_REFERENCE'; counts.agree++; }
      else { status='CHECK_OFFICIAL_AUCTION'; counts.differ++; counts.exceptions.push({listing:k,reason:'CHECK_OFFICIAL_AUCTION'}); }
    }
    if (details) coverage.push({listing:k,status});
  }
  if (details) counts.coverage=coverage;
  return { listings:listings.size, earlier, matched, ...counts };
}

export async function review(dir,session,selection=Object.keys(markets),details=false) {
  if (!selection.length || selection.some(m=>!Object.hasOwn(markets,m)) ||
      new Set(selection).size!==selection.length) throw Error('INVALID_MARKET_SELECTION');
  const report = { session, scope:'INTERNAL_DIAGNOSTIC', publicationApproved:false, modelInput:false, storedPairs:0, markets:[] };
  for (const [market,segment] of Object.entries(markets)) {
    if (!selection.includes(market)) continue;
    const candidate = candidateSessionMarkets[market];
    const row = { market, candidateOnly:!!candidate, segment };
    report.markets.push(row);
    try {
      const catalog = candidate ? JSON.parse(await readFile(candidate.catalogFile)) : await loadCompanyCatalog(market);
      const { lines, zipSha256, csvSha256 } = await readTapeZip(join(dir,segment+'.zip'));
      Object.assign(row,{zipSha256,csvSha256});
      let results = [];
      if (!candidate && /^\d{4}-\d\d-\d\d$/.test(session)) {
        const file = join('data/daily-sessions',market,session+'.json');
        const snapshot = await readFile(file,'utf8').then(JSON.parse).catch(e => {
          if (e.code !== 'ENOENT') throw e;
        });
        if (snapshot?.market === market && snapshot.session === session) results = snapshot.results;
      }
      Object.assign(row,compare(lines,market,session,catalog.shares,results,details));
    } catch (e) {
      row.blocked = /^[A-Z_]+$/.test(e.message) ? e.message : 'INPUT_UNAVAILABLE';
    }
  }
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(4);
  const selected=args.filter(arg=>arg!=='--details');
  const report = await review(process.argv[2],process.argv[3],selected.length?selected:undefined,args.includes('--details'));
  console.log(JSON.stringify(report,null,2));
  if (report.markets.some(m => m.blocked)) process.exitCode = 1;
}
