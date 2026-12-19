import assert from 'node:assert/strict';
import {primaryLines} from './primary-lines.mjs';
import {issuerPages} from './issuer-activities.mjs';
const proof=issuerPages().find(x=>x.symbol==='CDGP');
const a={...proof,segment:'AIM',after:[proof.lei],
  registry:'REGISTRY_MATCH',proof,next:'CHECK_DAILY_SOURCE'};
const h={...a,status:'DATED_MATCH',annualMatches:1,otherIsins:[],task:a.next};
const b={...a,market:'XSWX',segment:'Shares',unit:'CHF',symbol:undefined,isin:'B',next:'CHECK_PRIMARY'};
const [one,two]=primaryLines([a,b],[h]);
assert.equal(one.next,a.next);
assert.equal(two.next,'CHECK_PRIMARY_PER_CLASS');
assert.deepEqual(two.relatedIsins,[a.isin]);
assert.equal(two.storedPairs,0);
assert.equal(one.admitted,false);
for(const history of [[],[h,h],[{...h,unit:'GBP'}],[{...h,otherIsins:['C']}],[{...h,annualMatches:2}]])
  assert.equal(primaryLines([a],history)[0].next,'CHECK_LINE_CONTEXT');
assert.deepEqual(primaryLines([a,{...b,isin:a.isin,after:['M']}],[h])[0].flags,
  ['ISSUER_CONFLICT','MULTIPLE_MARKETS','MULTIPLE_UNITS']);
assert.equal(primaryLines([a,{...a}],[h])[0].next,'CHECK_LINE_CONTEXT');
assert.equal(primaryLines([{...a,next:'CHECK_SHARE_RIGHTS'}],[])[0].next,'CHECK_SHARE_RIGHTS');
assert.equal(primaryLines([{...b,after:[]}],[])[0].next,'CHECK_LINE_CONTEXT');

for(const change of [{lei:'other'},{unit:'GBP'},{isin:'other'},{symbol:'other'},
  {market:'other'},{legalName:'other'},{kind:'INVESTMENT'},{primary:null},{tradingVenue:{}}]){
  const [held]=primaryLines([{...a,proof:{...proof,...change}}],[h]);
  assert.equal(held.next,'CHECK_LINE_CONTEXT');
  assert.deepEqual(held.flags,['PRIMARY_EVIDENCE']);
}
assert.equal(primaryLines([a],[{...h,task:'CHECK_PRIMARY'}])[0].next,'CHECK_LINE_CONTEXT');
assert.equal(primaryLines([{...a,rights:'NON_VOTING'}],[h])[0].next,'CHECK_LINE_CONTEXT');
