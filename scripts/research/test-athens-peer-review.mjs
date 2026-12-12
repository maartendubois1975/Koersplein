import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { continuity, inspectPeer } from './athens-history-check.mjs';
import { compare } from './athens-peer-review.mjs';

const dir = 'research/admission/athens/';
const raw = await readFile(dir + 'peer-review-2026-12-11.json');
assert.equal(createHash('sha256').update(raw).digest('hex'), '5f14580da76dcc52ec855a29440a00ed64ac961338456fd54c80953730fb1ba1');
assert.doesNotMatch(raw.toString(), /"(open|high|low|close|volume|raw|prices)"\s*:/);
const report = JSON.parse(raw);
assert(report.retrospectiveOnly && !report.modelInput && !report.publicationApproved);
const peers = report.results.flatMap(r => r.peers);
assert.deepEqual(peers.map(p => p.consistent), [78,12,12,12,12,12,12,36]);
assert(peers.every(p => p.consistent + p.exceptions.length === p.total));
assert.equal(peers.flatMap(p => p.releases).filter(r => r.consistentPair).length, 26);
assert.equal(peers[0].continuity[0].samePriorClose, null);
assert.equal(peers[0].continuity.filter(e => e.samePriorClose).length, 37);
const anomalies = report.results[2].exceptions;
assert.equal(anomalies.length, 9);
assert(anomalies.every(e => e.samePriorClose));
assert.equal(anomalies.filter(e => e.flat).length, 5);
assert.equal(anomalies.filter(e => e.range === 'BELOW').length, 4);
assert.throws(() => inspectPeer('VRLS', 'LANAC'), /IDENTITY/);

const subject = JSON.parse(await readFile(dir + 'secondary-history-2026-12-11.json')).results[1];
const source = (kind, body) => ({
  observedAt: '2026-12-12T06:00:00.000Z',
  raw: '<link rel="canonical" href="https://stockanalysis.com/quote/ath/METK/' + kind + '/">(ATH:METK) Currency is EUR ' + body,
});
const company = source('company', '<td>ISIN Number</td><td>' + subject.isin + '</td>');
function exception(date) {
  const history = source('history', 'cols:["t","o","h","l","c","a","v"],v:[["' + date +
    '","2026-11-26"],[2,1],[2,1],[2,1],[1,1],[3,4],[1,1]]');
  return continuity(subject, company, history, date)[0];
}
assert.equal(exception('2026-11-27').samePriorClose, true);
assert.equal(exception('2026-11-30').samePriorClose, null);
const missing = compare(subject, { sessions: [subject.sessions.at(-1)] });
assert.equal(missing.consistent, 1);
assert.equal(missing.exceptions[0].peer, 'NO_MATCHING_SESSION');
assert(!missing.releases[0].consistentPair);
console.log('Athens peer review PASS (233 pairs, 47 exceptions, 26 consistent release pairs)');
