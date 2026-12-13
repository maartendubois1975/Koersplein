import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { evidence } from './athens-predecessors.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';
import { classify } from './euronext-session-review.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { checkDays } from './transfer-history.mjs';
import { releases } from './first-year-windows.mjs';

export function compare(rows, control, mic, start, end, events) {
  const indexed = new Map(control.map(r => [r.date,r]));
  if (!rows.length || indexed.size !== control.length || rows.length !== control.length ||
      new Set(rows.map(r=>r.date)).size !== rows.length) throw Error('TRANSFER_CARDINALITY');
  const closedReferences = [], exceptions = [], open = [];
  for (const row of rows) {
    const {date} = row;
    if (date < start || date > end || !isDeepStrictEqual(row,indexed.get(date))) throw Error('TRANSFER_MISMATCH');
    const status = classify(row);
    if (!sessionCalendar(mic,date).open) {
      if (status !== 'ZERO_REQUIRES_DATED_PROOF' || !(row.close > 0)) throw Error('CLOSED_ACTIVITY');
      closedReferences.push(date);
    } else {
      open.push(row);
      if (status !== 'POSITIVE_IN_RANGE') exceptions.push({date,status});
    }
  }
  const calendar = sessionCalendar(mic,start);
  const local = new Intl.DateTimeFormat('sv-SE',{timeZone:calendar.timezone});
  const windows = [];
  for (const {id,available_at,sourceSha256} of events) {
    const day = local.format(new Date(available_at));
    if (day < start || day >= end) continue;
    // Never skip a missing session to select a more convenient observation.
    const cursor = new Date(day);
    while (true) {
      cursor.setUTCDate(cursor.getUTCDate()+1);
      const date = cursor.toISOString().slice(0,10);
      if (date > end) break;
      if (!sessionCalendar(mic,date).open) continue;
      windows.push({id,available_at,sourceSha256,date,status:classify(indexed.get(date))});
      break;
    }
  }
  return {matched:rows.length, ...checkDays(open,mic,start,end), closedReferences, exceptions,
    calendarSource:calendar.sourceUrl, windows};
}

export async function build(dir) {
  const register = JSON.parse(await readFile('research/admission/2026-12-13/transfer-register.json'));
  const events = await releases();
  const results = [];
  for (const {symbol,isin,oldMic,mic,from,end} of register.results) {
    const start = from > '2026-01-01' ? from : '2026-01-01';
    const sources = [], series = [];
    for (const venue of [oldMic,mic]) {
      const key = isin+'-'+venue;
      const raw = await evidence(dir,key,'https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+key,sources);
      series.push(parseEuronextHistoryRows(decodeEuronextBody(raw.toString()),{includePriceDefinitions:true}));
    }
    results.push({symbol,isin,oldMic,mic,start,end,sources,...compare(...series,oldMic,start,end,events)});
  }
  return {method:'POST',adjusted:'N',nbSession:'100000',venueAttribution:'UNRESOLVED_IDENTICAL_SERIES',
    importAllowed:false,modelInput:false,commercialRightsVerified:false,transferRightsVerified:false,results};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
