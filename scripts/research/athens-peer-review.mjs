import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { profiles, inspectPeer, continuity } from './athens-history-check.mjs';

const baseline = await readFile('research/admission/athens/secondary-history-2026-12-11.json');
const hash = data => createHash('sha256').update(data).digest('hex');
export const baselineHash = hash(baseline);
if (baselineHash !== 'adeee8e2fcce84cd5603309106fae549d1aaf5ee73fbb32afef790474f1e49c1') throw Error('ATHENS_BASELINE');
const clean = 'POSITIVE_VOLUME_INDICATION';

export function compare(subject, peer) {
  const byDate = new Map(peer.sessions.map(s => [s.date, s.status]));
  const pairs = subject.sessions.map(({ date, status }) => ({
    date, subject: status, peer: byDate.get(date) ?? 'NO_MATCHING_SESSION'
  }));
  const exceptions = pairs.filter(p => p.subject !== clean || p.peer !== clean);
  const releases = subject.releases.map(({ id, nextSession }) => {
    const pair = pairs.find(p => p.date === nextSession);
    return { id, nextSession, consistentPair: !!pair && pair.subject === clean && pair.peer === clean };
  });
  const { sessions, ...identity } = peer;
  return { ...identity, total: pairs.length, consistent: pairs.length - exceptions.length, exceptions, releases };
}

export async function load(dir, symbol) {
  return Promise.all(['company', 'history'].map(async kind => {
    const path = join(dir, symbol + '.' + kind);
    return { raw: await readFile(path, 'utf8'), observedAt: (await stat(path)).mtime.toISOString() };
  }));
}

export async function review(subjectDir, peerDir) {
  const results = [];
  for (const subject of JSON.parse(baseline).results) {
    const { symbol, through } = subject;
    const files = await load(subjectDir, symbol);
    if (files.some((f, i) => hash(f.raw) !== subject.sources[i].sha256)) throw Error('ATHENS_SAMPLE_CHANGED');
    const exceptions = continuity(subject, ...files, through);
    const peers = [];
    for (const p of profiles.sectorComparisons.find(c => c.symbol === symbol).peers) {
      const peer = inspectPeer(symbol, p.symbol, ...await load(peerDir, p.symbol), through);
      peers.push(compare(subject, peer));
    }
    results.push({ symbol, through, exceptions, peers });
  }
  return { baselineHash, retrospectiveOnly: true, modelInput: false, publicationApproved: false, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await review(...process.argv.slice(2)), null, 2));
}
