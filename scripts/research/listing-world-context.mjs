import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { buildCandidateListingHistory, loadCandidateListingBoundaries } from '../history/candidate-listing-history.mjs';
import { validatePointInTimeEvents } from './external-signals.mjs';

function utcTime(value) {
  const parsed = new Date(value);
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value) ||
      !Number.isFinite(parsed.getTime()) || parsed.toISOString().replace('.000Z', 'Z') !== value.replace('.000Z', 'Z')) {
    throw new Error('Expected an exact UTC timestamp');
  }
  return parsed.getTime();
}

export async function buildListingWorldContext({ asOf, root = '.' } = {}) {
  const cutoff = utcTime(asOf);
  const [boundaries, history, raw] = await Promise.all([
    loadCandidateListingBoundaries(root),
    buildCandidateListingHistory({ root, includeSourceTiming: true }),
    readFile(root + '/data/research/world-events-v1.json', 'utf8'),
  ]);
  const { schemaVersion, coverage, events } = JSON.parse(raw);
  if (schemaVersion !== 1 || coverage !== 'PILOT_INCOMPLETE') throw new Error('Invalid world event catalog');
  const knownEvents = validatePointInTimeEvents(events).filter(event => {
    const available = utcTime(event.available_at);
    if (utcTime(event.event_at) > available || new URL(event.sourceUrl).protocol !== 'https:' ||
        !Number.isFinite(event.measurement?.value)) throw new Error('Invalid world event evidence: ' + event.id);
    return available <= cutoff;
  });
  const listings = [];
  for (const boundary of boundaries.events) {
    const { type, isin, mic, symbol, startDate, sourceUrl, observedAt } = boundary;
    if (type !== 'NEW_LISTING' || utcTime(observedAt) > cutoff || startDate > asOf.slice(0, 10)) continue;
    const snapshot = history.results.find(row => row.isin === isin && row.mic === mic);
    if (!snapshot) throw new Error('Missing reviewed history: ' + mic + ':' + isin);
    const firstYearEnd = new Date(startDate + 'T00:00:00Z');
    firstYearEnd.setUTCFullYear(firstYearEnd.getUTCFullYear() + 1);
    const end = firstYearEnd.toISOString();
    const verifiedPriceDates = utcTime(snapshot.observedAt) > cutoff ? [] : snapshot.bars
      .filter(bar => Date.parse(bar.date + 'T23:59:59Z') <= cutoff && bar.date < end.slice(0, 10)).map(bar => bar.date);
    listings.push({ isin, mic, symbol, startDate, firstYearEndExclusive: end.slice(0, 10), sourceUrl, observedAt,
      verifiedPriceDates,
      eventIds: knownEvents.filter(event => Date.parse(event.available_at) >= Date.parse(startDate + 'T00:00:00Z') &&
        Date.parse(event.available_at) < firstYearEnd.getTime()).map(event => event.id),
    });
  }
  return { schemaVersion: 1, scope: 'LISTING_WORLD_CONTEXT_RESEARCH', asOf,
    worldCoverage: coverage, inference: 'CONTEXT_ONLY', publicationApproved: false, events: knownEvents, listings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await buildListingWorldContext({ asOf: process.argv[2] }), null, 2));
}
