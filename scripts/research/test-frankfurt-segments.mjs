import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parse} from './frankfurt-segments.mjs';
import {build,merge} from './newconnect-coverage.mjs';

const header=['Market:;XFRA','Date Last Update:;15.12.2026',
  'MIC Code;Instrument Type;Currency;Product Status;Instrument Status;DisableOnBookTrading;Primary Market MIC Code;ISIN;Mnemonic;First Trading Date;Last Trading Date;Market Segment'].join('\n');
const line='XFRA;CS;EUR;Active;Active;N;FRAS;DE000PFSE253;PFS0;2026-01-02;;056';
const text=header+'\n'+line;
assert.equal(parse(text)[0].flags.length,0);
for(const bad of [text.replace('CS','ETF'),text.replace('2026-01','2027-01'),
  text.replace('15.12','14.12'),text.replace('EUR','USD'),text.replace(';;',';2026-12-14;')])
  assert.throws(()=>parse(bad));
assert.deepEqual(parse(text+'\n'+line.replace('FRAS','XFRA'))[0].flags,['IDENTITY_REVIEW']);
assert.deepEqual(parse(text.replace('253','254'))[0].flags,['IDENTITY_REVIEW']);
const read=async f=>JSON.parse(await readFile('research/admission/2026-12-15/'+f+'.json'));
const coverage=await read('xnco-coverage');
assert.deepEqual(await build(),coverage);
assert.equal(coverage.series.length,326);
assert.equal(coverage.allYears,201);
const sample={year:2025,days:['2025-01-02'],checked:{PLONESL00011:['2025-01-02']}};
assert.throws(()=>merge([sample,sample]),/SESSION_CONFLICT/);
assert.throws(()=>merge([{...sample,days:['2025-01-03']}]),/INVALID_SERIES/);
const proof=await read('frankfurt-segments');
assert.equal(proof.admitted+proof.archived,0);
assert.equal(proof.publication,false);
const leis=new Set();
for(const m of proof.worklist) {
  const rows=[...m.activityMatches,...m.repairs];
  assert.equal(rows.length,m.listedInFrankfurt);
  assert.equal(rows.filter(r=>r.lei).length,m.leiMatches);
  for(const r of m.activityMatches) {
    assert(r.lei && !leis.has(r.lei) && !r.flags.length);
    leis.add(r.lei);
    assert(Date.parse(r.published)<=Date.parse(r.observedAt));
  }
  assert(m.repairs.every(r=>r.flags.length));
}
