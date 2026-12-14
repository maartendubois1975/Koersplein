import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reconcile,datedListings,balanceStatus} from './disclosure-timing.mjs';
import {notice,telmes} from './issuer-releases.mjs';
const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
const {results}=await read('2026-12-14/issuer-releases');
const {records}=await read('2026-12-13/placement-register');
const {results:docs}=await read('2026-12-13/placement-documents');
const [ctus,outlet,tlm]=results;
const dated=await datedListings();
assert.deepEqual(dated.filter(r=>r.publishedAt).map(r=>r.symbol),['CTUS']);
assert.equal(ctus.publishedAt,'2026-11-18T06:30:00.000Z');
assert.equal(outlet.publishedAt,'2026-11-12T06:00:00.000Z');
assert.equal(balanceStatus(outlet,{available_at:'2026-11-12T05:59:59Z'}),'NOT_YET_AVAILABLE');
assert.equal(balanceStatus(outlet,{available_at:outlet.publishedAt}),'AVAILABLE');
assert.equal(balanceStatus(tlm,{available_at:outlet.publishedAt}),'PUBLICATION_UNPROVEN');
assert.equal(tlm.current+tlm.long,tlm.bankDebt);
assert.equal(tlm.change,295686);
assert.equal(tlm.priorNoteDifference,1);
assert.throws(()=>telmes(['','wrong']),/TELMES_SCOPE/);
for(const patch of [{publishedAt:'2025-01-01T00:00:00.000Z'},{publishedAt:'2099-01-01T00:00:00.000Z'},
  {sources:[ctus.sources[0],outlet.sources[1]]}]){
  assert.throws(()=>reconcile(records,docs,[{...ctus,...patch}]),/DISCLOSURE_CONFLICT/);
}
assert.throws(()=>reconcile(records,docs,[ctus,ctus]),/DISCLOSURE_CONFLICT/);
assert.throws(()=>notice('',ctus,['CTUS','12924388']),/NOTICE_SCOPE/);
const {results:windows}=await read('2026-12-14/financing-windows');
assert.ok(windows.find(r=>r.symbol==='OUTLT').observations.every(x=>x.balanceStatus==='NOT_YET_AVAILABLE'));
const fed=windows.find(r=>r.symbol==='CTUS').observations[0];
assert.ok(fed.placementKnown&&fed.blockers.includes('OVERLAP')&&fed.blockers.includes('REFERENCE_SCREEN'));
console.log('Disclosure timing PASS');
