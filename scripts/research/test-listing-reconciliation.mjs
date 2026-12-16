import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {nextStep,validateDetail,reconcile,totals} from './listing-reconciliation.mjs';

const listing='XAMS:NL0000852564',session='2026-12-16';
const market={market:'XAMS',candidateOnly:false,listings:1,noReference:1,
  review:0,agree:0,differ:0,noEligiblePrint:0,exceptions:[]};
const report={session,markets:[market]};
const detail={session,markets:[{...market,coverage:[{listing,status:'NO_REFERENCE'}]}]};
const company={market:'XAMS',mic:'XAMS',isin:'NL0000852564',selection:'REGISTER',
  recent:{[session]:'MISSING'},pairs:0,missing:[session]};
validateDetail(detail,report);
assert.throws(()=>validateDetail(detail,{...report,session:'2026-12-15'}),/REPORT_MISMATCH/);
const invalid=structuredClone(detail);
invalid.markets[0].coverage[0].status='NO_ELIGIBLE_PRINT';
assert.throws(()=>validateDetail(invalid,report),/COUNT_MISMATCH/);
invalid.markets[0].coverage.push(invalid.markets[0].coverage[0]);
assert.throws(()=>validateDetail(invalid,report),/INVALID_COVERAGE/);
const rows=reconcile([detail],[company],[{...company,lei:'other',mic:'XPAR',state:'REFERENCE_MATCH'}]);
assert.equal(rows[0].lei,null);
assert.equal(rows[0].currency,null);
assert.equal(rows[0].observedCurrency,'EUR');
assert.equal(rows[0].official,'MISSING');
assert.equal(totals(rows).markets.XAMS.archivePairs,0);
assert.equal(totals(rows).markets.XAMS.observedWithoutOfficial,1);
assert.throws(()=>reconcile([detail],[],[]),/LISTING_SCOPE/);
assert.throws(()=>reconcile([detail,detail],[company],[]),/DUPLICATE_MARKET/);
assert.throws(()=>reconcile([detail,{...detail,session:'2026-12-15'}],[company],[]),/MIXED_SESSIONS/);
assert.throws(()=>reconcile([detail],[{...company,selection:'CANDIDATE'}],[]),/CATALOG_SCOPE/);
assert.throws(()=>reconcile([detail],[{...company,recent:{}}],[]),/SESSION_SCOPE/);
assert.equal(nextStep('NO_TRADES','NO_REFERENCE'),'CHECK_SESSION_CONFLICT');
assert.equal(nextStep('MISSING','NO_ELIGIBLE_PRINT'),'AWAIT_OFFICIAL_SESSION');
assert.equal(nextStep('VOLUME_UNCONFIRMED','MATCH_REFERENCE'),'VERIFY_VOLUME');
assert.equal(nextStep('PAIR','NO_REFERENCE'),'REFERENCE_ONLY');
assert.equal(nextStep('OUTSIDE_REGISTER','NO_REFERENCE'),'CHECK_ADMISSION');
assert.throws(()=>nextStep('UNKNOWN','NO_REFERENCE'),/UNKNOWN_SESSION_STATE/);

const snapshot='../../research/admission/2026-12-16/';
const load=file=>JSON.parse(readFileSync(new URL(snapshot+file+'.json',import.meta.url)));
const evidence=load('listing-reconciliation');
const checked=new Set();
for(const name of ['six-current','oslo-current']) {
  const tape=load(name);
  assert.equal(tape.session,'2026-12-16');
  assert.equal(tape.storedPairs,0);
  assert.equal(tape.publicationApproved,false);
  for(const m of tape.markets) {
    assert.ok(!checked.has(m.market));
    checked.add(m.market);
    const summary=evidence.markets[m.market];
    assert.equal(summary.listings,m.listings);
    assert.equal(summary.currencyObserved,m.pairs);
    assert.equal(summary.observedWithoutOfficial,m.noReference);
    assert.equal(summary.missingSession+summary.outsideRegister,m.listings);
    assert.equal(m.listings,m.pairs+m.review+m.noEligiblePrint);
  }
}
assert.equal(checked.size,7);
