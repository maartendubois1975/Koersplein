import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { summarize, eventWindow } from './athens-market-context.mjs';
import { profiles, references, inspectReference } from './athens-history-check.mjs';

const read = async file => JSON.parse(await readFile(file));
const dir = 'research/admission/athens/';
const report = await read(dir + 'market-context-2026-12-11.json');
const { results } = await read(dir + 'secondary-history-2026-12-11.json');
const { events } = await read('data/research/world-events-v1.json');
assert.deepEqual(report.members.map(m => m.symbol), references);
assert.throws(() => inspectReference('VRLS'), /IDENTITY/);
const sample = report.members.map(member => {
  const row = profiles.rows.find(r => r.symbol === member.symbol);
  for (const key of ['isin','mic','lei']) assert.equal(member[key], row[key]);
  assert.equal(member.sector, row.sector.split(' / ')[0]);
  assert.deepEqual(member.exceptions, []);
  assert.equal(member.sources.length, 2);
  for (const [i, source] of member.sources.entries()) {
    assert.equal(source.url, 'https://stockanalysis.com/quote/ath/' + member.symbol + (i ? '/history/' : '/company/'));
    assert.match(source.sha256, /^[a-f0-9]{64}$/);
  }
  return { ...member, sessions: structuredClone(results[0].sessions) };
});
assert.deepEqual(summarize(results, sample, events), report);
assert.deepEqual(report.panels.map(p => p.consistentPairs), [1392,144,432]);
assert.equal(report.panels.flatMap(p => p.windows).reduce((n,w) => n + w.consistentPairs, 0), 144);
assert.equal(report.panels[2].windows.at(-1).consistentPairs, 0);
const days = results[0].sessions;
assert.deepEqual(eventWindow(days, '2026-12-09T22:01:00Z').map(s => s.date), ['2026-12-09','2026-12-11']);
assert.equal(eventWindow(days, '2026-07-02T12:00:00Z')[0], undefined);
assert.equal(eventWindow(days, '2026-12-11T12:00:00Z')[1], undefined);
assert.throws(() => summarize(results, [sample[0], sample[0]], events), /DUPLICATE/);
assert.throws(() => summarize(results, sample, []), /RELEASE_ID/);
assert.throws(() => summarize(results, sample, events.map(e => ({ ...e, sourceSha256: null }))), /RELEASE_SOURCE/);
sample[0].sessions.at(-1).status = 'MISSING';
const window = summarize(results, sample, events).panels[0].windows.at(-1);
assert.deepEqual(window.excludedReferences, ['AEGN']);
assert.equal(window.consistentPairs, 11);
sample[0].sessions.pop();
assert.throws(() => summarize(results, sample, events), /CALENDAR/);
console.log('Athens market context PASS (12 sectors, 1968 consistent pairs, 144 two-sided event comparisons)');
