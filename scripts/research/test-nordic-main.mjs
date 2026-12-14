import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {session,parsePage,validIsin,blockers,issuerKey} from './nordic-main.mjs';
const proof=JSON.parse(await readFile('research/admission/2026-12-14/nordic-main.json'));
assert.equal(proof.admitted,0);
assert.equal(proof.archiveAllowed,false);
assert.equal(proof.publication,false);
assert.equal(new Set(proof.sources.map(s=>s.url)).size,13);
const ids=new Set();
for (const m of proof.worklist) {
  const repairs=proof.repairs.filter(r=>r[0]===m.mic);
  assert.equal(m.listed+m.absent,m.leads.length+repairs.length);
  for (const [id] of m.leads) {
    assert.ok(validIsin(id) && !ids.has(id));
    ids.add(id);
  }
  assert.equal(session(proof.calendar,m.mic,'2026-12-11'),'FULL');
  assert.equal(session(proof.calendar,m.mic,'2026-12-12'),'CLOSED');
  assert.equal(session(proof.calendar,m.mic,'2027-03-26'),'CLOSED');
  assert.throws(()=>session(proof.calendar,m.mic,'2028-01-03'));
}
assert.equal(ids.size,470);
assert.equal(session(proof.calendar,'XSTO','2026-04-02'),'HALF');
assert.equal(session(proof.calendar,'XCSE','2026-04-02'),'CLOSED');
assert.equal(session(proof.calendar,'XHEL','2027-12-06'),'CLOSED');
assert.equal(session(proof.calendar,'XICE','2026-08-03'),'CLOSED');
assert.equal(session(proof.calendar,'XSTO','2026-06-05'),'FULL');
assert.equal(issuerKey('Maersk A'),issuerKey('Maersk B'));
assert.equal(validIsin('XICE:ALVO'),false);
assert.equal(validIsin('DK0010244426'),false);
const share={isin:'DK0010244425',currency:'DKK',fullName:'Maersk A',symbol:'MAERSK A',assetClass:'SHARES',sector:'Industrials'};
const page={status:{rCode:200},data:{pagination:{total:1,page:1,totalPages:1},instrumentListing:{rows:[share]}}};
const [row]=parsePage(page,'XCSE','LARGE_CAP');
assert.throws(()=>parsePage(page,'XCSE','SPAC'));
assert.ok(blockers(row,true,false).includes('MULTIPLE_LISTINGS'));
assert.ok(blockers(row,false,true).includes('MULTIPLE_LISTINGS'));
for (const word of ['UCITS','SPAC','ETF','Fund','Warrant'])
  assert.ok(blockers({...row,fullName:word},false,false).includes('VEHICLE_REVIEW'));
share.assetClass='BONDS';
assert.throws(()=>parsePage(page,'XCSE','LARGE_CAP'));
share.assetClass='SHARES';
page.data.pagination.totalPages=2;
assert.throws(()=>parsePage(page,'XCSE','LARGE_CAP'));
console.log('Nordic main market and calendar checks passed');
