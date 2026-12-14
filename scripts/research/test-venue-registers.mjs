import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const proof=JSON.parse(await readFile('research/admission/2026-12-14/venue-registers.json'));
const {venues}=JSON.parse(await readFile('research/admission/2026-12-14/regional-venues.json'));
for (const [mic,m] of Object.entries(venues)) {
  const compared=proof.frankfurtComparisons[mic];
  assert.deepEqual(compared.matches,Object.values(m.references).flat().sort());
  assert.deepEqual(compared.newMatches,m.newReferences);
}
assert.equal(proof.admitted,0);
assert.equal(proof.archiveAllowed,false);
assert.equal(proof.publication,false);
assert.equal(proof.sources.length,10);
assert.equal(proof.exceptionsSweden['2026-12-24'],'Closed');
assert.equal(proof.exceptionsSweden['2027-03-25'],'Half day');
assert.equal(proof.XNGM.review.length+proof.XNGM.repairs.length,98);
assert.equal(proof.XSAT.review.length+proof.XSAT.repairs.length,136);
assert.ok(proof.XSAT.review.every(([,url])=>url.includes('InstrumentId=XSAT')));
execFileSync('python3',['-B','-c',`
import runpy,datetime
m=runpy.run_path('scripts/research/venue-registers.py')
r={'MIC Code':'XFRA','Instrument Type':'CS','Currency':'EUR','Instrument Status':'Active',
   'Product Status':'Active','DisableOnBookTrading':'N','Mnemonic':'ABC',
   'First Trading Date':'2026-01-01','Last Trading Date':''}
day=datetime.date(2026,12,14)
assert m['active'](r,day)
for k,v in [('MIC Code','XETR'),('Instrument Type','ETF'),('DisableOnBookTrading','Y'),
            ('First Trading Date','2026-12-15'),('Last Trading Date','2026-12-13')]:
    assert not m['active']({**r,k:v},day)
assert not m['screen']([('Example ETF','url'),('A','a'),('a','b')])['review']
`]);
console.log('Venue register checks passed');
