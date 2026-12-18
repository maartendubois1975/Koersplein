import assert from 'node:assert/strict';
import {delta,continuity} from './post-refresh-review.mjs';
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
const baseline={...old,first:old.session,last:old.session,noTrades:0,notListed:0,repairs:[],latest:'VERIFIED'};
const issue={date:day,listing:id.listing,status:'MISSING'};
const gap={...baseline,latest:'MISSING',repairs:[issue]};
assert.equal(continuity(baseline,gap,day),'FIRST');
const prior={...issue,date:old.session};
const earlier={...baseline,repairs:[prior]};
const repeated={...gap,repairs:[prior,issue]};
assert.equal(continuity(earlier,repeated,day),'REOPENED');
assert.equal(continuity({...earlier,latest:'MISSING'},repeated,day),'REPEATED');
assert.equal(continuity(baseline,{...baseline,noTrades:1,latest:'NO_TRADES'},day),null);
assert.equal(continuity(baseline,{...baseline,last:day},day),null);
assert.throws(()=>continuity(earlier,gap,day),/HISTORY_DRIFT/);
assert.throws(()=>continuity(baseline,{...gap,repairs:[]},day),/REPAIR_MISMATCH/);
assert.throws(()=>continuity(baseline,{...gap,latest:'VERIFIED',last:day},day),/SPURIOUS_REPAIR/);
for(const change of [{first:day},{last:day},{noTrades:1},{notListed:1},{symbol:'other'}])
  assert.throws(()=>continuity(baseline,{...gap,...change},day),/HISTORY_DRIFT/);
