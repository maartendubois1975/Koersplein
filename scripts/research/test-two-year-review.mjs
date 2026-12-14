import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assess,build,panel} from './reference-coverage.mjs';
import {reconcile} from './two-year-review.mjs';
import {timeline} from './segment-year.mjs';

const read=async name=>JSON.parse(await readFile('research/admission/2026-12-14/'+name+'.json'));
const src=await read('two-year-review');
const annual=await readFile('research/admission/2026-12-13/annual-exceptions.json');
assert.equal(src.annualSha256,createHash('sha256').update(annual).digest('hex'));
const {post,listings}=src;
assert.equal(listings.length,17);
assert.equal(listings.reduce((n,x)=>n+x.prior.count,0),4262);
for(const r of listings){
  const base=JSON.parse(annual).listings.find(x=>x.isin===r.isin&&x.mic===r.mic);
  assert.equal(r.sources[0].sha256,base.sources[1].sha256);
  assert.deepEqual(r.overlap,base.coverage);
  assert.deepEqual(r.review,base.review);
  const sessions=timeline([],r.mic,post.startdate,post.enddate).sessions;
  assert.equal(sessions.length,r.prior.count+r.overlap.count);
  assert.equal(r.exceptions.length,sessions.length-r.prior.positiveInRange-r.overlap.positiveInRange);
  assert.equal(new Set(r.exceptions.map(x=>x.date)).size,r.exceptions.length);
}
const id=listings.find(x=>x.symbol==='IDNTT');
const status=d=>assess(id,d,post);
assert.equal(status('2026-12-03'),'CONFIRMED_NO_TRADE');
assert.equal(status('2026-11-30'),'ZERO_REQUIRES_DATED_PROOF');
assert.equal(status('2026-04-09'),'INCOMPLETE_POSITIVE');
assert.equal(status('2026-12-10'),'PRICE_REVIEW');
assert.equal(status('2026-12-05'),'CLOSED');
assert.equal(status('2026-12-14'),'OUTSIDE');
assert.equal(assess({...id,prior:{missing:['2025-01-02']}},'2025-01-02',post),'MISSING');
const row={date:'2026-12-03',volume:0};
assert.throws(()=>reconcile([row],[{...row,volume:10}],id.mic),/REVISED_OVERLAP/);
assert.throws(()=>reconcile([row],[],id.mic),/REVISED_OVERLAP/);
const report=await build();
assert.deepEqual(report,await read('reference-coverage'));
const all=report.panels.flatMap(x=>x.windows);
assert.equal(all.length,58);
assert.equal(all.filter(x=>x.complete).length,14);
for(const p of report.panels) for(const w of p.windows){
  assert.ok(!w.available.includes(p.reference.peer)&&!w.available.includes(p.symbol));
  if(w.complete) assert.ok(w.pairedBoth&&!w.overlapping.length&&!w.excluded.length);
}
assert.throws(()=>panel(report.panels[0],{}, {...src,listings:[id,id]}),/REFERENCE_SCOPE/);
console.log('Two-year review PASS');
