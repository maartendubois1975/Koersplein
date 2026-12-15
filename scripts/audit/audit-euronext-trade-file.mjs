import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { validSessionDate } from '../../daily-session-view.mjs';

const run = promisify(execFile);

const fields = ['TradingDateTime', 'MifidInstrumentID', 'MifidPrice', 'MifidQuantity',
  'MifidPriceNotation', 'MifidCurrency', 'Venue', 'MmtMarketMechanism',
  'MmtNegotiationIndicator', 'MmtModificationIndicator', 'MmtBenchMarkIndicator',
  'MmtContributionToPrice', 'MmtContingentTransactionIndicator', 'PublicationDateTime', 'TradeUniqueIdentifier'];

export function csvRow(line) {
  const pattern = /(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/y;
  const cells = [];
  do {
    const match = pattern.exec(line);
    if (!match) throw Error('INVALID_EURONEXT_CSV_CELL');
    cells.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] === '') return cells;
  } while (pattern.lastIndex <= line.length);
  return cells;
}

export async function auditEuronextFile(lines, shares, session, parentMic, { listingDetails = false, quarantineConflicts = false } = {}) {
  if (!validSessionDate(session)) throw Error('INVALID_EURONEXT_TAPE_SESSION');
  const catalog = new Map(shares.map(share => [
    (share.primaryMic || share.mic || parentMic) + ':' + share.isin, share,
  ]));
  if (!catalog.size || catalog.size !== shares.length) throw Error('INVALID_EURONEXT_TAPE_REGISTER');
  const listingMics = shares.map(share => share.primaryMic || share.mic || parentMic);
  const milan = listingMics.every(mic => ['MTAA', 'EXGM'].includes(mic));
  const oslo = listingMics.every(mic => ['XOSL', 'MERK', 'XOAS'].includes(mic));
  if (listingDetails && !milan && !oslo) throw Error('DETAILS_REQUIRE_REVIEWED_MARKET_FAMILY');
  const dates = {}, venues = {}, mechanisms = {};
  const observed = new Set(), book = new Set(), details = new Map();
  const ids = new Map(), conflicts = new Map();
  const publicationDates = {}, otherSessionNotices = [], cancelledTradeIds = [];
  const sessionAtNoon = new Date(session + 'T12:00:00Z');
  const localHour = Number(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(sessionAtNoon));
  const continuousEnd = session + 'T' + String(17 - (localHour - 12)).padStart(2, '0') + ':30:00';
  const finalInterval = continuousEnd.slice(0, 14) + '20:00';
  let columns, width, lineNumber = 0, eligibleRows = 0, bookRows = 0, nonMatchingValues = 0;
  for await (const line of lines) {
    lineNumber++;
    if (lineNumber === 1) continue;
    if (lineNumber === 2) {
      const header = csvRow(line.replace(/^\uFEFF/, '').trim());
      width = header.length;
      columns = fields.map(field => header.indexOf(field));
      if (columns.slice(0, listingDetails ? fields.length : fields.length - 2).includes(-1)) throw Error('UNRECOGNIZED_EURONEXT_TAPE_SCHEMA');
      continue;
    }
    if (!line.trim()) continue;
    const row = csvRow(line);
    if (row.length !== width) throw Error('UNRECOGNIZED_EURONEXT_TAPE_ROW_' + lineNumber);
    const [timestamp, isin, price, quantity, priceUnit, currency, mic, mechanism, negotiation, modification, benchmark, contribution, contingent, publication, tradeId] =
      columns.map(index => index < 0 ? '' : row[index].trim());
    const date = timestamp.slice(0, 10);
    if (!validSessionDate(date) || !/^[A-Z0-9]{4}$/.test(mic)) throw Error('INVALID_EURONEXT_TAPE_IDENTITY_' + lineNumber);
    dates[date] = (dates[date] ?? 0) + 1;
    venues[mic] = (venues[mic] ?? 0) + 1;
    const key = mic + ':' + isin, share = catalog.get(key);
    if (listingDetails && quarantineConflicts) {
      const publicationDate = publication.slice(0, 10);
      if (!validSessionDate(publicationDate)) throw Error('INVALID_EURONEXT_TRADE_PROVENANCE_' + lineNumber);
      publicationDates[publicationDate] = (publicationDates[publicationDate] ?? 0) + 1;
      if (share && date !== session) otherSessionNotices.push({ mic, isin, executionDate: date,
        publicationDate, tradeId, modification });
    }
    if (!share || date !== session) continue;
    if (priceUnit !== 'MONE' || currency !== (share.currency || 'EUR') ||
        !Number.isFinite(Number(price)) || Number(price) <= 0 ||
        !Number.isSafeInteger(Number(quantity)) || Number(quantity) <= 0) {
      nonMatchingValues++;
      continue;
    }
    if (listingDetails) {
      if (!tradeId || !Number.isFinite(Date.parse(timestamp)) || !Number.isFinite(Date.parse(publication))) {
        throw Error('INVALID_EURONEXT_TRADE_PROVENANCE_' + lineNumber);
      }
      const id = mic + ':' + tradeId;
      const signature = JSON.stringify([timestamp, isin, price, quantity, mechanism, negotiation, modification, benchmark, contribution, contingent]);
      if (!details.has(key)) details.set(key, { isin, mic, symbol: share.symbol, trades: 0,
        totalVolume: 0, bookVolume: 0, darkVolume: 0, offBookVolume: 0, unclassifiedVolume: 0,
        first: null, last: null, lastCandidatePrices: new Set(), high: null, low: null, finalIntervalValue: 0, finalIntervalVolume: 0,
        closingPhasePrices: new Set(), modifications: 0 });
      if (ids.has(id)) {
        const previous = ids.get(id);
        // An exact cancellation of an off-book trade changes volume only.
        // Book and dark-reference cancellations can affect prices and stay for review.
        const originalSignature = JSON.stringify([timestamp, isin, price, quantity, mechanism, negotiation, '-', benchmark, contribution, contingent]);
        if (quarantineConflicts && modification === 'CANC' && mechanism === '4' && previous.signature === originalSignature) {
          if (!previous.cancelled) {
            const entry = details.get(key), units = Number(quantity);
            const volumeField = { '3': 'darkVolume', '4': 'offBookVolume' }[mechanism] || 'unclassifiedVolume';
            entry.trades--;
            entry.totalVolume -= units;
            entry[volumeField] -= units;
            eligibleRows--;
            mechanisms[mechanism]--;
            if (!entry.trades) observed.delete(key);
            previous.cancelled = true;
            cancelledTradeIds.push({ isin, mic, tradeId });
          }
          continue;
        }
        if (previous.signature !== signature) {
          if (!quarantineConflicts) throw Error('CONFLICTING_EURONEXT_TRADE_ID_' + id);
          for (const affected of [previous.key, key]) {
            if (!conflicts.has(affected)) conflicts.set(affected, new Set());
            conflicts.get(affected).add(id);
          }
        }
        continue;
      }
      ids.set(id, { signature, key });
      const entry = details.get(key), value = Number(price), units = Number(quantity);
      entry.trades++;
      entry.totalVolume += units;
      if (!Number.isSafeInteger(entry.totalVolume)) throw Error('UNSAFE_EURONEXT_TOTAL_VOLUME');
      const volumeField = { '1': 'bookVolume', '3': 'darkVolume', '4': 'offBookVolume' }[mechanism] || 'unclassifiedVolume';
      entry[volumeField] += units;
      if (modification !== '-') entry.modifications++;
      if (quarantineConflicts && mechanism === '3' && benchmark === 'RFPT' &&
          [negotiation, modification, contribution, contingent].every(flag => flag === '-')) {
        entry.darkReferenceHigh = entry.darkReferenceHigh == null ? value : Math.max(entry.darkReferenceHigh, value);
        entry.darkReferenceLow = entry.darkReferenceLow == null ? value : Math.min(entry.darkReferenceLow, value);
      }

      if (mechanism === '1' && [negotiation, modification, benchmark, contribution, contingent].every(value => value === '-')) {
        const trade = { timestamp, publication, price: value };
        const order = row => row.timestamp + '|' + row.publication;
        if (!entry.first || order(trade) < order(entry.first)) entry.first = trade;
        if (!entry.last || order(trade) > order(entry.last)) { entry.last = trade; entry.lastCandidatePrices = new Set([value]); }
        else if (order(trade) === order(entry.last)) entry.lastCandidatePrices.add(value);
        entry.high = entry.high == null ? value : Math.max(entry.high, value);
        entry.low = entry.low == null ? value : Math.min(entry.low, value);
        if (milan && timestamp >= finalInterval && timestamp < continuousEnd) {
          entry.finalIntervalValue += value * units;
          entry.finalIntervalVolume += units;
        }
        const auctionEnd = continuousEnd.slice(0, 14) + '36:00';
        if (milan && timestamp >= continuousEnd && timestamp < auctionEnd) entry.closingPhasePrices.add(value);
      }
    }
    eligibleRows++;
    observed.add(key);
    mechanisms[mechanism] = (mechanisms[mechanism] ?? 0) + 1;
    if (mechanism === '1' && [negotiation, modification, benchmark, contribution, contingent].every(value => value === '-')) {
      bookRows++;
      book.add(key);
    }
  }
  if (!columns || !dates[session]) throw Error('EURONEXT_TAPE_SESSION_ABSENT ' + session);
  return { session, dates, venues, approved: catalog.size, observed: observed.size, bookObserved: book.size,
    ...(quarantineConflicts ? { publicationDates, otherSessionNotices, cancelledTradeIds } : {}),
    eligibleRows, bookRows, unqualifiedRows: nonMatchingValues, mechanisms,
    observedListings: [...observed].sort(), bookListings: [...book].sort(),
    ...(listingDetails ? { listings: [...details.values()].filter(entry => entry.trades || conflicts.has(entry.mic + ':' + entry.isin)).map(({ finalIntervalValue, finalIntervalVolume, closingPhasePrices, lastCandidatePrices, ...entry }) => ({
      ...entry, ...(conflicts.has(entry.mic + ':' + entry.isin) ? {
        conflictingTradeIds: [...conflicts.get(entry.mic + ':' + entry.isin)].sort(),
      } : {}),
      lastCandidatePrices: [...lastCandidatePrices].sort((a, b) => a - b), finalIntervalVolume,
      finalIntervalVwap: finalIntervalVolume ? finalIntervalValue / finalIntervalVolume : null,
      closingPhasePrices: [...closingPhasePrices].sort((a, b) => a - b),
    })).sort((a, b) => (a.mic + a.isin).localeCompare(b.mic + b.isin)) } : {}) };
}

export async function readTapeZip(filename) {
  const { stdout: csv } = await run('unzip', ['-p', filename, 'Trades_Equities.csv'], {
    encoding: 'buffer', maxBuffer: 128 * 1024 * 1024, timeout: 35000,
  });
  return { lines: csv.toString('utf8').split(/\r?\n/),
    csvSha256: createHash('sha256').update(csv).digest('hex'),
    zipSha256: createHash('sha256').update(await readFile(filename)).digest('hex') };
}

async function reviewPublicationFile(source, catalog, session) {
  const tape = await auditEuronextFile(source.lines, catalog.shares, session, catalog.mic, {
    listingDetails: true, quarantineConflicts: true,
  });
  if (Object.keys(tape.publicationDates).some(date => date !== session) || Object.keys(tape.dates).some(date => date > session)) {
    throw Error('CANDIDATE_TAPE_PUBLICATION_SESSION_MISMATCH');
  }
  return tape;
}

// Absence must not be inferred from the eligible trade projection: a row
// with an unsupported currency, a modification or an off-venue print is
// still evidence and must veto an absence-based decision.
export function inspectPublishedTapeCoverage(lines, session, isins) {
  if (!validSessionDate(session) || !Array.isArray(isins) || !isins.length) throw Error('TAPE_COVERAGE_SCOPE_INVALID');
  const required = ['TradingDateTime', 'PublicationDateTime', 'MifidInstrumentID', 'Venue'];
  const header = csvRow((lines[1] ?? '').replace(/^\uFEFF/, '').trim());
  const columns = required.map(name => header.indexOf(name));
  if (columns.includes(-1) || new Set(header).size !== header.length) throw Error('TAPE_COVERAGE_SCHEMA_INVALID');
  const targets = new Set(isins), hits = new Set(), venueRows = {};
  for (const line of lines.slice(2)) {
    if (!line.trim()) continue;
    const row = csvRow(line);
    if (row.length !== header.length) throw Error('TAPE_COVERAGE_ROW_INVALID');
    const [execution, publication, isin, venue] = columns.map(i => row[i]);
    if (!Number.isFinite(Date.parse(execution)) || !Number.isFinite(Date.parse(publication)) ||
        publication.slice(0, 10) !== session || execution.slice(0, 10) > session ||
        !/^[A-Z0-9]{4}$/.test(venue)) throw Error('TAPE_COVERAGE_DATE_OR_VENUE_MISMATCH');
    if (targets.has(isin)) hits.add(isin);
    if (execution.startsWith(session + 'T')) venueRows[venue] = (venueRows[venue] ?? 0) + 1;
  }
  if (!Object.keys(venueRows).length) throw Error('TAPE_COVERAGE_EMPTY');
  return { venueRows, hits: [...hits].sort() };
}

export async function auditPublishedTapeCoverage(filename, session, isins) {
  const { lines, zipSha256, csvSha256 } = await readTapeZip(filename);
  return { ...inspectPublishedTapeCoverage(lines, session, isins), zipSha256, csvSha256 };
}

export async function auditEuronextTapeZip(filename, catalog, session, { laterPublications = [] } = {}) {
  const source = await readTapeZip(filename);
  let tape = await reviewPublicationFile(source, catalog, session);
  const correctionLines = [], correctionSources = [];
  const sessions = new Set();
  const header = csvRow(source.lines[1].replace(/^\uFEFF/, '').trim());
  const timestampColumn = header.indexOf('TradingDateTime');
  for (const later of laterPublications) {
    if (!validSessionDate(later.session) || later.session <= session || sessions.has(later.session)) {
      throw Error('CANDIDATE_CORRECTION_SESSION_MISMATCH');
    }
    sessions.add(later.session);
    const correction = await readTapeZip(later.file);
    await reviewPublicationFile(correction, catalog, later.session);
    const correctionHeader = csvRow(correction.lines[1].replace(/^\uFEFF/, '').trim());
    if (JSON.stringify(correctionHeader) !== JSON.stringify(header)) throw Error('CANDIDATE_CORRECTION_SCHEMA_MISMATCH');
    const notices = correction.lines.slice(2).filter(line => line.trim() && csvRow(line)[timestampColumn].slice(0, 10) === session);
    correctionLines.push(...notices);
    correctionSources.push({ session: later.session, rows: notices.length,
      tapeZipSha256: correction.zipSha256, tapeCsvSha256: correction.csvSha256 });
  }
  if (correctionLines.length) {
    tape = await auditEuronextFile([...source.lines, ...correctionLines], catalog.shares, session, catalog.mic, {
      listingDetails: true, quarantineConflicts: true,
    });
  }
  return { tape, csvSha256: source.csvSha256, ...(correctionSources.length ? { correctionSources } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, directory, session] = process.argv.slice(2);
  if (!input || !directory || !session) throw Error('Gebruik: node scripts/audit/audit-euronext-trade-file.mjs trades.csv bedrijven.json YYYY-MM-DD');
  const catalog = JSON.parse(await readFile(directory, 'utf8'));
  const lines = createInterface({ input: createReadStream(input), crlfDelay: Infinity });
  console.log(JSON.stringify(await auditEuronextFile(lines, catalog.shares || Object.values(catalog.instruments), session, catalog.mic || catalog.market, { listingDetails: process.argv.includes('--listing-details') }), null, 2));
}
