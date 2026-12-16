import assert from 'node:assert/strict';
import {organisation,review,summary} from './swedish-issuers.mjs';

const isin='SE0006091476',lei='549300KPG3MTPY88U971';
const row={isin,lei,market:'XSAT',local:{mic:'XSAT',symbol:'ABI',first:'2014-08-22'}};
const venue=['XSAT',isin,lei,'Example','SEK','2014-08-22',true];
const response={
  meta:{pagination:{total:1,currentPage:1,lastPage:1},goldenCopy:{publishDate:'2026-12-15'}},
  links:{first:'https://api.gleif.org/api/v1/lei-records?filter%5Bisin%5D='+isin},
  data:[{id:lei,attributes:{lei,entity:{jurisdiction:'SE',registeredAt:{id:'RA000544'},
    legalName:{name:'Example'},registeredAs:'556027-1305',status:'ACTIVE',category:'GENERAL'},
    registration:{status:'ISSUED',corroborationLevel:'FULLY_CORROBORATED'}}}]
};
const check=(records=[venue],data=response)=>review(row,records,data,'2026-12-16');
assert.equal(organisation('5560271305'),'5560271305');
assert.equal(organisation('556027-1306'),null);
assert.equal(organisation('5500000000'),null);
assert.equal(organisation('556027 1305'),null);
const result=check([venue,['OTHR',isin,lei,null,null,null,false],['ELSE',isin,'different',null,null,null,true]]);
assert.deepEqual(result.otherVenues,['ELSE','OTHR']);
assert.deepEqual(result.otherRequests,['ELSE']);
assert.equal(result.issuerConflict,true);
assert.equal(result.organisation,'5560271305');
assert.equal(result.tradingCurrency,null);
assert.equal(result.primaryConfirmed,false);
assert.equal(result.admitted,false);
assert.equal(check([[...venue.slice(0,5),'2020-01-01',true]]).firstDateReview,true);
assert.throws(()=>check([]),/VENUE_CHANGED/);
assert.throws(()=>check([venue,venue]),/VENUE_CHANGED/);
assert.equal(check([venue],{...response,data:[]}).issue,'AMBIGUOUS_OR_UNDATED');
assert.equal(review(row,[venue],response,'2020-01-01').issue,'AMBIGUOUS_OR_UNDATED');
response.data[0].attributes.entity.registeredAt.id='OTHER';
assert.equal(check().organisation,null);
assert.equal(summary([result,check()]).markets.XSAT.registry,1);
response.links.first+='&filter%5Bisin%5D='+isin;
assert.throws(()=>check(),/ISIN_BINDING/);
console.log('Swedish issuer checks passed');
