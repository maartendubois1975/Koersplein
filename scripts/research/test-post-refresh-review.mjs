import assert from 'node:assert/strict';
import {delta} from './post-refresh-review.mjs';
const day='2026-12-17';
const id={market:'XAMS',listing:'XAMS:example',symbol:'A'};
const old={...id,verified:1,session:'2026-12-16'};
const row={...id,selection:'REGISTER',session:day,official:'PAIR',observedCurrency:'EUR'};
const h={...id,latest:'VERIFIED',verified:2,last:day,archiveCurrency:'EUR'};
assert.equal(delta(old,row,h,day).newPairs,1);
for(const status of ['NO_TRADES','MISSING','NOT_LISTED']){
  assert.equal(delta(old,{...row,official:status},{...h,latest:status,verified:1,last:old.session},day).newPairs,0);
}
for(const change of [{listing:'other'},{market:'XPAR'},{session:day},{verified:2},{verified:0}])
  assert.throws(()=>delta({...old,...change},row,h,day));
for(const change of [{symbol:'B'},{observedCurrency:'GBP'},{selection:'OTHER'},{official:'MISSING'}])
  assert.throws(()=>delta(old,{...row,...change},h,day));
assert.throws(()=>delta(old,row,{...h,last:old.session},day));
