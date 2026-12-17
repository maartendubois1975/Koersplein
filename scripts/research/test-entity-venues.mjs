import assert from 'node:assert/strict';
import {reconcile} from './entity-venues.mjs';
const listing={market:'XETR',mic:'XETR',isin:'A',symbol:'AB',task:'CHECK_VENUE'};
const line={isin:'A',symbol:'AB',currency:'EUR',disposition:'FRANKFURT_IPO_REVIEW'};
const issuer={...line,issuerId:'LEI:B',segment:'Scale'};
function check(changes={},lines=[line],records=[issuer]){
  const [row]=reconcile([{lei:'B',listings:[{...listing,...changes}]}],lines,records);
  if(row){
    assert.equal(row.admitted,false);
    assert.equal(row.primaryVerified,false);
    assert.equal(row.storedPairs,0);
  }
  return row?.next;
}
assert.equal(check(),'CHECK_ACTIVITY_AND_PRIMARY');
assert.equal(check({market:'XLON'}),'CROSS_LISTING_ONLY');
assert.equal(check({mic:'XSWX'}),'CROSS_LISTING_ONLY');
assert.equal(check({task:'EXISTING_REGISTER'}),undefined);
assert.equal(check({},[]),'NO_REFERENCE');
assert.equal(check({symbol:'XX'}),'SYMBOL_REVIEW');
assert.equal(check({},[line,line]),'AMBIGUOUS');
assert.equal(check({},[{...line,disposition:'INACTIVE'}]),'INACTIVE');
assert.equal(check({},[line],[]),'CHECK_PRIMARY');
for(const change of [{currency:'GBP'},{issuerId:'LEI:C'},{symbol:'AC'}])
  assert.equal(check({},[line],[{...issuer,...change}]),'ISSUER_RECORD_REVIEW');
