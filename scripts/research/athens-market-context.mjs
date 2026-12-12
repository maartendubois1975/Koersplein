import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { inspectReference, references } from './athens-history-check.mjs';
import { baselineHash, load } from './athens-peer-review.mjs';

const clean = 'POSITIVE_VOLUME_INDICATION';
const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Athens' });

export function eventWindow(sessions, availableAt) {
  const date = local.format(new Date(availableAt));
  // Skip the entire release date, even if the announcement was after the close.
  return [sessions.findLast(s => s.date < date), sessions.find(s => s.date > date)];
}

export function summarize(subjects, sample, events) {
  for (const key of ['symbol', 'lei', 'isin', 'sector']) {
    if (new Set(sample.map(r => r[key])).size !== sample.length) throw Error('ATHENS_DUPLICATE_' + key);
  }
  const calendar = subjects[0].sessions;
  const members = sample.map(({ sessions, ...identity }) => {
    if (sessions.length !== calendar.length || sessions.some((s, i) => s.date !== calendar[i].date)) {
      throw Error('ATHENS_REFERENCE_CALENDAR');
    }
    return { ...identity, exceptions: sessions.filter(s => s.status !== clean) };
  });
  const panels = subjects.map(({ symbol, sessions, releases }) => {
    const dates = new Set(sessions.filter(s => s.status === clean).map(s => s.date));
    const consistentPairs = sample.reduce((n, member) =>
      n + member.sessions.filter(s => dates.has(s.date) && s.status === clean).length, 0);
    const windows = releases.map(({ id, nextSession }) => {
      const matches = events.filter(e => e.id === id);
      if (matches.length !== 1) throw Error('ATHENS_RELEASE_ID');
      const { available_at, sourceSha256 } = matches[0];
      if (!/^[a-f0-9]{64}$/.test(sourceSha256)) throw Error("ATHENS_RELEASE_SOURCE");
      const [before, after] = eventWindow(sessions, available_at);
      if ((after?.date ?? null) !== nextSession) throw Error('ATHENS_RELEASE_DATE');
      const excluded = sample.filter(m => ![before, after].every(day =>
        day && m.sessions.some(s => s.date === day.date && s.status === clean))).map(m => m.symbol);
      return { id, available_at, sourceSha256, before: before ?? null, after: after ?? null,
        excludedReferences: excluded, consistentPairs: before?.status === clean && after?.status === clean
          ? sample.length - excluded.length : 0 };
    });
    return { symbol, totalPairs: sessions.length * members.length, consistentPairs, windows };
  });
  return { baselineHash, retrospectiveOnly: true, modelInput: false, publicationApproved: false, members, panels };
}

export async function build(dir) {
  const { results } = JSON.parse(await readFile('research/admission/athens/secondary-history-2026-12-11.json'));
  const { events } = JSON.parse(await readFile('data/research/world-events-v1.json'));
  const sample = [];
  for (const symbol of references) sample.push(inspectReference(symbol, ...await load(dir, symbol)));
  return summarize(results, sample, events);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]), null, 2));
}
