import assert from 'node:assert/strict';
import {primaryLines} from './primary-lines.mjs';
const a={isin:'A',market:'XLON',symbol:'ABC',unit:'GBX',segment:'AIM',after:['L'],
  registry:'REGISTRY_MATCH',proof:{kind:'ACTIVITY'},next:'CHECK_DAILY_SOURCE'};
const h={...a,status:'DATED_MATCH',annualMatches:1,otherIsins:[],task:a.next};
const b={...a,market:'XSWX',segment:'Shares',unit:'CHF',symbol:undefined,isin:'B',next:'CHECK_PRIMARY'};
const [one,two]=primaryLines([a,b],[h]);
assert.equal(one.next,a.next);
assert.equal(two.next,'CHECK_PRIMARY_PER_CLASS');
assert.deepEqual(two.relatedIsins,['A']);
assert.equal(two.storedPairs,0);
assert.equal(one.admitted,false);
for(const history of [[],[h,h],[{...h,unit:'GBP'}],[{...h,otherIsins:['C']}],[{...h,annualMatches:2}]])
  assert.equal(primaryLines([a],history)[0].next,'CHECK_LINE_CONTEXT');
assert.deepEqual(primaryLines([a,{...b,isin:'A',after:['M']}],[h])[0].flags,
  ['ISSUER_CONFLICT','MULTIPLE_MARKETS','MULTIPLE_UNITS']);
assert.equal(primaryLines([a,{...a}],[h])[0].next,'CHECK_LINE_CONTEXT');
assert.equal(primaryLines([{...a,next:'CHECK_SHARE_RIGHTS'}],[])[0].next,'CHECK_SHARE_RIGHTS');
assert.equal(primaryLines([{...b,after:[]}],[])[0].next,'CHECK_LINE_CONTEXT');
