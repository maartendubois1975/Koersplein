import assert from 'node:assert/strict';
import {registration,venue,assess,summary} from './europe-entity-review.mjs';
const lei='259400JHH1S2I2S4O735',isin='PLCPTRT00014',mic='XWAR';
const entity={lei,name:'Example',status:'ACTIVE',category:'GENERAL',registration:'ISSUED',
  updated:'2026-12-15',renewal:'2027-12-15',authority:'RA000001',number:'123',jurisdiction:'PL',validation:'FULLY_CORROBORATED'};
assert.equal(registration(entity,lei),'REGISTRY_MATCH');
assert.equal(registration(undefined,lei),'NOT_FOUND');
assert.throws(()=>registration({...entity,lei:'bad'},lei),/ENTITY_ID/);
for(const patch of [{category:'FUND'},{expiration:'2026-12-15'},{registration:'LAPSED'},
  {number:''},{updated:'2026-12-17'},{renewal:'2026-12-14'},{validation:'PARTIALLY_CORROBORATED'}])
  assert.notEqual(registration({...entity,...patch},lei),'REGISTRY_MATCH');
const record=[mic,isin,lei,'Example','EUR','2025-01-01',true];
assert.equal(venue(mic,lei,[[...record.slice(0,6),false]],[]),'NO_ISSUER_REQUEST');
assert.equal(venue(mic,lei,[record],[{mic,lei,kind:'TermntdRcrd'}]),'END_REVIEW');
assert.equal(venue(mic,lei,[record],[{mic,lei:'other'}]),'ISSUER_CONFLICT');
assert.equal(venue('XETR',lei,[record],[]),'NO_LOCAL_REFERENCE');
const listing={market:mic,mic,name:'Example',isin,currency:'PLN'};
const input={...listing,status:'NEW_LINK',before:[lei],after:[lei]};
const rows=assess([input],[listing],{[lei]:entity},[record],[]);
assert.equal(rows[0].evidenceGrantsAdmission,false);
assert.equal(rows[0].currency,'PLN');
assert.equal(summary([...rows,...rows]).uniqueIssuers,1);
assert.throws(()=>assess([input],[{...listing,isin:'wrong'}],{},[],[]),/LISTING_SCOPE/);

import {priorities} from './entity-worklist.mjs';
const registered={...rows[0],selection:'REGISTER',symbol:'A'};
const history={market:mic,listing:mic+':'+isin,symbol:'A',verified:2};
assert.throws(()=>priorities([registered],[],[]),/ARCHIVE_SCOPE/);
assert.throws(()=>priorities([registered],[],[history,history]),/ARCHIVE_SCOPE/);
assert.throws(()=>priorities([registered],[],[{...history,symbol:'B'}]),/ARCHIVE_SCOPE/);
const linked=priorities([registered],[],[history])[0].listings[0];
assert.equal(linked.coverage.verified,2);
assert.equal(linked.task,'EXISTING_REGISTER');
assert.equal(priorities(rows,[])[0].listings[0].task,'CHECK_ACTIVITY_AND_PRIMARY');
assert.equal(priorities([...rows,...rows],[])[0].listings[0].task,'CHECK_MULTIPLE_LISTINGS');
