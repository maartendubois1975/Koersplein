import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { firstYearArchive } from './first-year-archive.mjs';
import { validatePointInTimeEvents } from './external-signals.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const read = async file => JSON.parse(await readFile(file));
export async function releases() {
  const sources = await Promise.all(['v1', 'autumn-2026'].map(id => read('data/research/world-events-' + id + '.json')));
  const events = validatePointInTimeEvents(sources.flatMap(s => s.events));
  for (const e of events) {
    if (Date.parse(e.event_at) > Date.parse(e.available_at) || !/^[a-f0-9]{64}$/.test(e.sourceSha256) ||
        !Number.isFinite(e.measurement.value)) throw Error('INVALID_RELEASE_EVIDENCE');
  }
  return events.sort((a,b) => Date.parse(a.available_at) - Date.parse(b.available_at));
}

// Historical releases remain immutable. A revision only becomes visible at its own release.
export function payrollsAt(events, cutoff) {
  if (!Number.isFinite(Date.parse(cutoff)) || !cutoff.endsWith('Z')) throw Error('UTC_REQUIRED');
  const known = new Map();
  for (const e of events) {
    if (Date.parse(e.available_at) > Date.parse(cutoff) || e.measurement.name !== 'monthly_nonfarm_payroll_change') continue;
    const period = /^bls-payrolls-(\d{4}-\d{2})-first-release$/.exec(e.id)?.[1];
    if (!period || known.has(period)) throw Error('INVALID_INITIAL_RELEASE');
    const add = (month, value) => known.set(month, { value, availableAt: e.available_at, source: e.id });
    add(period, e.measurement.value);
    for (const r of e.revisionsAtRelease ?? []) {
      if (r.period >= period || !Number.isInteger(r.revised) ||
          (known.has(r.period) && known.get(r.period).value !== r.previous)) throw Error('REVISION_CHAIN');
      add(r.period, r.revised);
    }
  }
  return Object.fromEntries(known);
}

export function windows(listing, events, secondary) {
  const { symbol, mic, isin, sessions } = listing;
  const zone = sessionCalendar(mic, sessions[0].date).timezone;
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: zone });
  const clean = secondary ? ['POSITIVE_VOLUME_INDICATION'] : ['VERIFIED_BAR','DAILY_TRADE'];
  const rows = [];
  for (const e of events) {
    const day = local.format(new Date(e.available_at));
    if (day < sessions[0].date || day > sessions.at(-1).date) continue;
    const side = s => s ? { date: s.date, status: s.status } : null;
    const before = side(sessions.findLast(s => s.date < day));
    const after = side(sessions.find(s => s.date > day));
    // Include neighbouring announcements on boundary dates to flag possible confounding.
    const overlapping = events.filter(other => {
      const date = local.format(new Date(other.available_at));
      return other.id !== e.id && before && after && date >= before.date && date <= after.date;
    }).map(other => other.id);
    rows.push({ id: e.id, before, after, overlapping,
      bothObserved: clean.includes(before?.status) && clean.includes(after?.status) });
  }
  return { symbol, mic, isin, secondary, rows };
}

export function evidenceQueue(listings, gaps) {
  const requests = [];
  for (const { symbol, mic, isin, rows } of listings) {
    const dates = new Map();
    for (const row of rows) {
      for (const s of [row.before, row.after]) {
        if (!s || ['NO_TRADE', 'VERIFIED_BAR', 'DAILY_TRADE', 'POSITIVE_VOLUME_INDICATION'].includes(s.status)) continue;
        const prior = dates.get(s.date);
        if (prior && prior.status !== s.status) throw Error('CONFLICTING_SESSION');
        const match = gaps.find(g => g.mic === mic && g.isin === isin && g.symbol === symbol);
        const diagnostic = match?.sessions.find(d => d.date === s.date)?.status ?? null;
        const item = prior ?? { symbol, mic, isin, ...s, diagnostic, eventIds: [] };
        item.eventIds.push(row.id);
        dates.set(s.date, item);
      }
    }
    requests.push(...dates.values());
  }
  return requests.sort((a,b) => b.eventIds.length - a.eventIds.length || a.date.localeCompare(b.date));
}

export async function build() {
  const asOf = '2026-12-12T15:53:00Z';
  const archive = await firstYearArchive(asOf);
  const athens = await read('research/admission/athens/secondary-history-2026-12-11.json');
  const events = (await releases()).filter(e => Date.parse(e.available_at) <= Date.parse(asOf));
  const gaps = await read('research/admission/2026-12-12/milan-gap-status.json');
  const listings = [...archive.listings.map(l => windows(l, events, false)),
    ...athens.results.map(l => windows(l, events, true))];
  return { asOf, retrospectiveOnly: true, modelInput: false, publicationApproved: false,
    releases: events.map(({id, available_at, sourceSha256}) => ({id, available_at, sourceSha256})),
    listings, evidenceQueue: evidenceQueue(listings, gaps.results) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(), null, 2));
}
