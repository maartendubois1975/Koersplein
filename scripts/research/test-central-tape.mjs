import assert from 'node:assert/strict';
import {screen,inspect} from '../history/central-tape-review.mjs';
import {candidateCollectionMarkets,europeAdmissionPlan} from '../history/europe-admission.mjs';
const date='2026-12-14',isin='DE0007164600';
const share={mic:'XETR',primaryMic:'XETR',isin,symbol:'SAP',issuerId:'test',currency:'EUR',
  primaryListingStatus:'RESEARCH_CANDIDATE',operatingCompanyStatus:'VERIFIED_OPERATING'};
const lookup=new Map([[isin,[{currency:'EUR',symbol:'SAP',primary:'XFRA'}]]]);
const check=s=>screen({mic:s.mic,shares:[s]},lookup);
const scope=check(share);
assert.equal(scope[0].inspect,true);
assert.equal(scope[0].primary,false);
assert.equal(check({...share,issuerId:null})[0].inspect,false);
assert.equal(check({...share,symbol:'WRONG'})[0].inspect,false);
assert.equal(check({...share,mic:'XWBO',primaryMic:'XWBO'})[0].inspect,false);
const trade={messageId:'XETA'+isin+'EUR1',rts:1,tradingDateAndTime:date+'T08:00:00.123456789Z',
  publicationDateAndTime:date+'T08:00:00.223456789Z',venueOfExecution:'XETA',venueOfPublication:'XCEF',
  transactionIdentificationCode:'001',instrumentIdentificationCode:isin,price:10,quantity:20,
  priceNotation:'MONE',priceCurrency:'EUR',tradingSystem:'CLOB'};
const run=(...rows)=>inspect(rows.map(r=>JSON.stringify({...trade,...r})),date,scope,new Date('2026-12-15T01:00Z'));
assert.equal((await run({flags:'ALGO'})).counts.PRINT_PAIR,1);
assert.equal((await run({},{tradingSystem:'RETL'})).excluded,1);
for(const patch of [{flags:'CANC'},{quantity:0},{priceCurrency:'USD'},{price:0},{extra:true}])
  assert.equal((await run(patch)).counts.REVIEW,1);
assert.equal((await run({},{})).counts.REVIEW,1);
assert.equal((await run({},{price:11,transactionIdentificationCode:'002'})).counts.REVIEW,1);
await assert.rejects(run({publicationDateAndTime:'other'}),/DATE/);
await assert.rejects(run({venueOfExecution:'XEMA'}),/NO_MATCH/);
await assert.rejects(inspect([],date,scope,new Date(date+'T13:00Z')),/SESSION/);
const plan=structuredClone(europeAdmissionPlan);
plan.markets.find(m=>m.mic==='XETR').daySource='https://invalid.example';
assert.throws(()=>candidateCollectionMarkets(plan),/DETR_SOURCE/);
