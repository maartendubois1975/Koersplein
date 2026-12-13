import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { releases } from './first-year-windows.mjs';
const read = async f => JSON.parse(await readFile('research/admission/'+f+'.json'));
const local = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Athens'});

// Calendar boundaries used only to reject invalid joins. They do not assert a trade.
export function boundary(row, date) {
  if (!validSessionDate(date)) throw Error('INVALID_BOUNDARY_DATE');
  if (date >= row.start) return 'NEW_LINE_PERIOD';
  if (!row.notice) return 'NOTICE_REQUIRED';
  return date <= row.notice.lastTradingDate ? 'BEFORE_CHANGE' : 'BETWEEN_LINES';
}

export function assess(row, events) {
  const excludedCalendarDates = [];
  if (row.notice) {
    if (row.notice.lastTradingDate > row.registrationEnd || row.registrationEnd >= row.start) throw Error('BOUNDARY_ORDER');
    const d = new Date(row.notice.lastTradingDate);
    for (d.setUTCDate(d.getUTCDate()+1); d < new Date(row.start); d.setUTCDate(d.getUTCDate()+1)) {
      excludedCalendarDates.push(d.toISOString().slice(0,10));
    }
  }
  const end = new Date(row.start);
  end.setUTCFullYear(end.getUTCFullYear()+1);
  const excludedFromIPO = events.filter(e => {
    const date = local.format(new Date(e.available_at));
    return date >= row.start && date < end.toISOString().slice(0,10);
  }).map(e=>e.id);
  return { symbol:row.symbol, oldIsin:row.oldIsin, newIsin:row.newIsin, start:row.start,
    excludedCalendarDates, excludedFromIPO, adjustmentAllowed:false, status:row.status };
}

export async function buildReview() {
  const {rows} = await read('2026-12-13/bank-actions');
  const {reviews} = await read('2026-12-12/athens-issuer-changes');
  const p = reviews.find(r=>r.symbol==='TPEIR').transition;
  rows.push({symbol:'TPEIR',oldIsin:p.oldIsin,newIsin:p.newIsin,start:p.newAdmission,
    registrationEnd:p.effectiveDate, notice:p, status:'ISSUER_TERMS'});
  const events = (await releases()).filter(e => Date.parse(e.available_at)<=Date.parse('2026-12-12T23:59:59Z'));
  const {listings} = await read('2026-12-12/first-year-windows');
  if (rows.some(r=>listings.some(l=>[r.oldIsin,r.newIsin].includes(l.isin)))) throw Error('IPO_CONFLICT');
  return { retrospectiveOnly:true, modelInput:false, publicationApproved:false, rows:rows.map(r=>assess(r,events)) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await buildReview(),null,2));
}
