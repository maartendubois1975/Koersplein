import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {validIsin} from './nordic-main.mjs';
const proof=JSON.parse(await readFile('research/admission/2026-12-14/regional-venues.json'));
const {venues:v}=proof;
assert.equal(proof.archiveAllowed,false);
assert.equal(proof.publication,false);
assert.equal(proof.admitted,0);
assert.equal(new Set(proof.sources.map(s=>s.url)).size,40);
assert.equal(Object.keys(v).length,10);
assert.ok(!v.XGAT && v.TGAT.segments.includes('XGAT'));
const unique=new Set();
for (const [mic,m] of Object.entries(v)) {
  const ids=[];
  for (const [segment,list] of Object.entries(m.references)) {
    assert.ok(segment===mic || m.segments.includes(segment));
    for (const isin of list) {
      assert.ok(validIsin(isin) && !unique.has(isin));
      unique.add(isin);
      ids.push(isin);
    }
  }
  assert.deepEqual([...m.overlap,...m.newReferences].sort(),ids.sort());
  assert.ok(m.approvedOverlap.every(x=>m.overlap.includes(x)));
}
assert.equal(unique.size,431);
assert.equal(Object.values(v).flatMap(m=>m.newReferences).length,10);
assert.equal(v.TGAT.localMatches.length,11);
assert.equal(v.XBRN.localEquities.length,13);
assert.equal(v.XBRN.localMatches.length,2);
assert.equal(v.TGAT.exceptionsBerlinTime['2026-12-24'],'CLOSED');
assert.deepEqual(v.TGAT.exceptionsBerlinTime['2027-12-30'],['07:30','14:00']);
execFileSync('python3',['-B','-c',`
import runpy
module=runpy.run_path('scripts/research/regional-venues.py')
op=module['operator']
rows={'TEST':{'MIC':'TEST','OPERATING MIC':'TEST','STATUS':'ACTIVE','OPRT/SGMT':'OPRT'},
      'SEGM':{'MIC':'SEGM','OPERATING MIC':'TEST','STATUS':'ACTIVE','OPRT/SGMT':'SGMT'}}
assert op(rows,'SEGM')=='TEST'
rows['TEST']['STATUS']='EXPIRED'
assert op(rows,'SEGM') is None
assert op(rows,'NONE') is None
assert not module['listed'](dict(InstrumentType='ETF',BxListed='BX Listed',DomesticForeign='Domestic'))
assert not module['listed'](dict(InstrumentType='Equity',BxListed='',DomesticForeign='Foreign'))
`]);
console.log('Regional venue reconciliation passed');
