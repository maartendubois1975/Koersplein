import assert from 'node:assert/strict';
import {selectionDelta} from './selection-delta.mjs';
import {digest} from './verify-session-history.mjs';

const base={market:'XLON',segment:'AIM',isin:'A',symbol:'A',unit:'GBX',name:'Example',
  lei:'L',after:['L'],admitted:false,storedPairs:0};
const other={...base,isin:'B',symbol:'B'};
const current={...base,proof:{...base,kind:'ACTIVITY',raw:'private'}};
const line={...base,next:'CHECK_PRIMARY'};
function run(old=[other,base],rows=[current,other],lines=[other,line]){
  return selectionDelta(old,rows,lines,{detailsSha256:digest(old)},
    {inputs:[digest(rows)],detailsSha256:digest(lines)});
}
const changes=run();
assert.equal(changes.length,1);
assert.equal(changes[0].task,'CHECK_PRIMARY');
assert.equal(changes[0].firstNew,null);
assert.equal(changes[0].newPairs,0);
assert.ok(!JSON.stringify(changes).includes('private'));
assert.deepEqual(run([current,other]),[]);
assert.throws(()=>run([base,base]),/AMBIGUOUS_SELECTION/);
assert.throws(()=>run([other]),/SELECTION_SIZE/);
assert.throws(()=>run([current,other],[base,other]),/REVIEW_CHANGED/);
assert.throws(()=>run(undefined,undefined,[other,{...line,lei:'other'}]),/UNBOUND_SELECTION/);
assert.throws(()=>run(undefined,undefined,[other,{...line,unit:'GBP'}]),/SELECTION_DRIFT/);
assert.throws(()=>run([{...base,storedPairs:1},other]),/NOT_RESEARCH_ONLY/);
assert.throws(()=>selectionDelta([],[],[],{},{}),/SELECTION_DIGEST/);
const unknown={...other,segment:null};
assert.deepEqual(run([base,unknown],[unknown,current],[line,unknown]),changes);
assert.throws(()=>run([{...base,segment:null},other],[{...current,segment:null},other],
  [{...line,segment:null},other]),/UNBOUND_SELECTION/);
