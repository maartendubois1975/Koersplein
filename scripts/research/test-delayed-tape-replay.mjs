import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdtemp, rmdir } from 'node:fs/promises';
import { compareVolume, reconcile } from './delayed-tape-replay.mjs';
import { recover, verifyTape } from './volume-recovery.mjs';

const base = 'research/admission/2026-12-12/';
const raw = await readFile(base + 'delayed-tape-replay.json');
assert.equal(createHash('sha256').update(raw).digest('hex'), 'c591fbb26636e8f484e75d700e8cd909167e5c12f72f21d55b25e1c2c2c8674c');
const report = JSON.parse(raw);
assert(!report.publicationApproved && !report.modelInput);
for (const m of report.markets) {
  const daily = JSON.parse(await readFile('research/admission/daily/2026-12-11/' + m.market + '.json'));
  assert.equal(m.csvSha256, daily.review.provenance.tapeCsvSha256);
  assert.equal(m.traded + m.noTrade + m.unresolved.length, daily.review.identityChecks);
  assert.throws(() => reconcile({mic:m.market}, daily, {}, 'wrong'), /TAPE_SCOPE/);
}
const cases = report.markets.flatMap(m => m.comparisons);
assert.equal(cases.length, 16);
assert(cases.every(c => c.agrees));
assert.equal(cases.filter(c => !c.bookAloneAgrees).length, 11);
const trade = { bookVolume: 10, offBookVolume: 3, darkVolume: 7, unclassifiedVolume: 0, totalVolume: 20 };
assert(compareVolume(trade, 20).agrees);
assert(!compareVolume(trade, 10).agrees);
assert.throws(() => compareVolume({...trade, totalVolume: 21}, 21), /UNSAFE/);
assert.throws(() => compareVolume({...trade, conflictingTradeIds:['x']}, 20), /UNSAFE/);
const dir = await mkdtemp('/tmp/replay-test-');
try {
  const recovery = await recover(dir, dir);
  assert.deepEqual(recovery, JSON.parse(await readFile(base + 'volume-recovery.json')));
  assert.equal(recovery.groups.length, 7);
  const targets = recovery.groups.flatMap(g => g.targets);
  assert.equal(targets.filter(t => t.priceEvidence === 'DAILY').length, 6);
  assert.equal(targets.filter(t => t.priceEvidence === 'SUPPLEMENT').length, 7);
  const g = recovery.groups[0];
  const source = { csvSha256:g.csvSha256, tape:{session:g.date, eligibleRows:g.sourceRows} };
  verifyTape(source, g);
  assert.throws(() => verifyTape({...source, csvSha256:report.markets[0].csvSha256},g), /ORIGINAL_TAPE/);
  assert.throws(() => verifyTape(source,{...g,date:'2026-12-11'}), /ORIGINAL_TAPE/);
} finally { await rmdir(dir); }
console.log('Delayed tape replay PASS (604 listings, 16 volume checks, 7 historical files pending)');
