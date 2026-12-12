import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { releases } from './first-year-windows.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const read = async f => JSON.parse(await readFile(f));
export function classify(r) {
  if (r.type === 'EXIT') {
    if (!r.end || r.end >= r.effectiveDate || (r.lastTradingDate && r.lastTradingDate > r.end)) throw Error('EXIT_CONFLICT');
    return 'EXIT';
  }
  if (r.expectedStart && r.start !== r.expectedStart) throw Error('START_CONFLICT');
  if (r.type !== 'ISSUER_PROFILE') return r.type;
  if (r.start === r.issuerListingDate) return 'ISSUER_DATE_MATCH';
  if (r.segmentSince === r.start && r.priorVenues.length) return 'SEGMENT_HISTORY';
  return 'PREDECESSOR_REVIEW';
}

export function eligibleEvents(r, events) {
  if (classify(r) !== 'NEW_LISTING') return [];
  const local = new Intl.DateTimeFormat('sv-SE', {timeZone:sessionCalendar(r.mic,r.start).timezone});
  const end = new Date(r.start);
  end.setUTCFullYear(end.getUTCFullYear()+1);
  return events.filter(e => {
    const day = local.format(new Date(e.available_at));
    return day >= r.start && day < end.toISOString().slice(0,10) && Date.parse(e.available_at) <= Date.parse(r.observedAt);
  }).map(e => e.id);
}

export async function build() {
  const { rows } = await read('research/admission/2026-12-12/firds-listings.json');
  const { members } = await read('research/admission/athens/market-context-2026-12-11.json');
  const { listings } = await read('research/admission/2026-12-12/first-year-windows.json');
  const events = await releases();
  const firstYear = rows.filter(r => classify(r) === 'NEW_LISTING').map(r => {
    const matches = listings.filter(l => l.isin === r.isin && l.mic === r.mic && l.symbol === r.symbol);
    const eventIds = eligibleEvents(r, events);
    if (matches.length !== 1 || JSON.stringify(matches[0].rows.map(e => e.id)) !== JSON.stringify(eventIds)) {
      throw Error('FIRST_YEAR_WINDOW_MISMATCH');
    }
    return { symbol:r.symbol, start:r.start, eventIds };
  });
  const references = members.map(m => {
    const matches = rows.filter(r => r.symbol === m.symbol && r.lei === m.lei && r.isin === m.isin && r.mic === m.mic);
    if (matches.length !== 1) throw Error('REFERENCE_IDENTITY');
    const { symbol, start, issuerListingDate } = matches[0];
    return { symbol, start, issuerListingDate, lineTenYearsAtWindowStart:start <= '2016-07-02' };
  });
  const review = rows.filter(r => !['NEW_LISTING','ISSUER_DATE_MATCH'].includes(classify(r)))
    .map(r => ({ symbol:r.symbol, mic:r.mic, isin:r.isin, reason:classify(r), start:r.start,
      issuerDate:r.issuerListingDate, lastTradingDate:r.lastTradingDate, end:r.end, effectiveDate:r.effectiveDate,
      priorVenues:r.priorVenues }));
  return { retrospectiveOnly:true, publicationApproved:false, modelInput:false, firstYear, references, review };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
