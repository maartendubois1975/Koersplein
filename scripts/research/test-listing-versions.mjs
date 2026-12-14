import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extend} from './milan-versions.mjs';
import {check} from './kongsberg-split.mjs';
import {timeline} from './segment-year.mjs';
const read=async name=>JSON.parse(await readFile('research/admission/2026-12-14/'+name+'.json'));
const {rows}=await read('reference-identity');
const split=await read('kongsberg-split');
const kog=rows.find(x=>x.symbol==='KOG');
assert.equal(split.capitalOre,split.sharesAfter*split.nominalOre.new);
assert.equal(split.nominalOre.old,split.ratio.new*split.nominalOre.new);
assert.equal(split.mergeAllowed,false);
assert.equal(split.quarantinedSessions.length,103);
assert.deepEqual(split.quarantinedSessions,timeline([],'XOSL','2025-01-01',kog.predecessor.end).sessions.map(x=>x.date));
assert.throws(()=>check(kog,'',''),/SPLIT_TERMS/);
assert.throws(()=>check({...kog,start:'2025-06-04'},'',''),/SPLIT_SCOPE/);
const {versions,changes}=await read('milan-versions');
const pry=rows.find(x=>x.symbol==='PRY');
const v=versions.find(x=>x.symbol==='PRY');
const day=d=>d+'T00:00:00Z';
const d={id:v.prior.recordId,isin:pry.isin,lei:pry.lei,mic:pry.mic,rca_mic:pry.mic,gnr_cfi_code:pry.cfi,
  mrkt_issr_trdng_rqst_flag:'Yes',status:'UNCH',mrkt_trdng_start_date:day(pry.start),
  never_published_flag:'0',latest_received_flag:'0',publication_date:v.prior.publication,
  valid_from_date:day(v.prior.start),published_from_date:day(v.prior.start),
  valid_to_date:day(v.prior.end),published_to_date:day(v.prior.end)};
const run=patch=>extend(pry,{...d,...patch},v.sources[0].observedAt);
assert.deepEqual(run({}),v.prior);
for(const patch of [{lei:kog.lei},{mic:'XOSL'},{never_published_flag:'1'},{publication_date:day('2099-01-01')}])
  assert.throws(()=>run(patch),/VERSION_IDENTITY/);
assert.throws(()=>run({valid_to_date:day('2026-09-14'),published_to_date:day('2026-09-14')}),/VERSION_GAP/);
assert.equal(v.covered,432);
assert.equal(versions.find(x=>x.symbol==='IDNTT').remaining,95);
assert.equal(changes.length,8);
assert.ok(changes.every(x=>!x.after.retrospectiveComplete&&!x.after.placementKnown&&
  x.before.blocked.some(y=>y.symbol==='PRY')&&!x.after.blocked.some(y=>y.symbol==='PRY')));
console.log('Listing versions PASS');
