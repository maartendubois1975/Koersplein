import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { firstYearArchive } from './first-year-archive.mjs';
import { releases, windows, evidenceQueue } from './first-year-windows.mjs';
import { validatePointInTimeEvents } from './external-signals.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const read = async path => JSON.parse(await readFile(path));
export function snapshot(events, cutoff) {
  const time = Date.parse(cutoff);
  if (!Number.isFinite(time) || !cutoff.endsWith('Z')) throw Error('UTC_CUTOFF');
  const ppi = {}, revisions = [];
  let cpi = null;
  for (const e of validatePointInTimeEvents(events).sort((a,b)=>Date.parse(a.available_at)-Date.parse(b.available_at))) {
    if (!(Date.parse(e.event_at)<=Date.parse(e.available_at))) throw Error('INVALID_TIME');
    if (Date.parse(e.available_at)>time || e.family!=='inflation') continue;
    const [,kind,period] = e.id.match(/^bls-(cpi|ppi)-(2026-\d\d)-first-release$/);
    if (kind==='cpi') {
      cpi = {period,value:e.measurement.value,id:e.id};
      continue;
    }
    if (e.vintage?.[period]!==e.measurement.value) throw Error('INITIAL_VALUE');
    for (const [month,value] of Object.entries(e.vintage)) {
      if (!Number.isFinite(value) || month>period || (month!==period && !ppi[month])) throw Error('BROKEN_VINTAGE');
      if (ppi[month] && ppi[month].value!==value) {
        revisions.push({month,previous:ppi[month].value,value,id:e.id,available_at:e.available_at});
      }
      ppi[month] = {value,id:e.id};
    }
  }
  return {cpi,ppi,revisions};
}

export async function build() {
  const asOf = '2026-12-12T15:53:00Z';
  const {events} = await read('data/research/inflation-vintages-2026.json');
  const all = await releases();
  for (const e of events) {
    const old = all.find(a=>a.id===e.id);
    if (!old) all.push(e);
    else {
      if (old.sourceSha256!==e.sourceSha256 || old.available_at!==e.available_at ||
          old.measurement.value!==e.measurement.value) throw Error('SOURCE_CONFLICT');
      all[all.indexOf(old)] = e;
    }
  }
  all.sort((a,b)=>Date.parse(a.available_at)-Date.parse(b.available_at));
  const base = 'research/admission/';
  const archive = await firstYearArchive(asOf);
  const raw = await readFile(base+'athens/secondary-history-2026-12-11.json');
  const peers = await read(base+'athens/peer-review-2026-12-11.json');
  if (createHash('sha256').update(raw).digest('hex')!==peers.baselineHash) throw Error('PEER_BASELINE');
  const listings = [];
  for (const listing of [...archive.listings,...JSON.parse(raw).results]) {
    const secondary = !archive.listings.includes(listing);
    const start = listing.sessions[0].date;
    const local = new Intl.DateTimeFormat('sv-SE',{timeZone:sessionCalendar(listing.mic,start).timezone});
    const prior = all.filter(e=>local.format(new Date(e.available_at))<start);
    const {cpi,ppi} = snapshot(prior,asOf);
    const result = windows(listing,all,secondary);
    result.rows = result.rows.filter(r=>all.some(e=>e.id===r.id && e.family==='inflation'));
    if (secondary) {
      const group = peers.results.find(g=>g.symbol===listing.symbol);
      for (const r of result.rows) {
        r.peerIndications = group.peers.map(p=>{
          if (p.total!==listing.sessions.length || group.through!==listing.sessions.at(-1).date) throw Error('PEER_PERIOD');
          const status = s=>s ? p.exceptions.find(x=>x.date===s.date)?.peer ?? 'POSITIVE_VOLUME_INDICATION' : null;
          return {symbol:p.symbol,isin:p.isin,before:status(r.before),after:status(r.after)};
        });
      }
    }
    listings.push({...result,start,priorDayContext:{cpi,ppi}});
  }
  const gaps = await read(base+'2026-12-12/milan-gap-status.json');
  return {asOf,retrospectiveOnly:true,modelInput:false,publicationApproved:false,
    revisions:snapshot(all,asOf).revisions,listings,evidenceQueue:evidenceQueue(listings,gaps.results)};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
