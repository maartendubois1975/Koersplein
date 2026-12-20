import assert from 'node:assert/strict';
import {digest} from './verify-session-history.mjs';
import {gaps} from './archive-line-gaps.mjs';
const wrap=details=>({details,summary:{collectionAuthorized:false,newPairs:0,detailsSha256:digest(details)}});
const row={market:'XDUB',date:'2026-12-18',symbol:'TEST',status:'VERIFIED'};
const a={...row,listing:'XMSM:IE00BF0L3536'};
const b={...row,mic:'XMSM',isin:'IE00BF0L3536'};
assert.equal(gaps(wrap([a]),wrap([b])).summary.pending,0);
for(const [change,reason] of [[{date:'2026-12-17'},'ISIN_ABSENT'],[{mic:'XDUB'},'MIC_DIFFERENT'],
  [{symbol:'OTHER'},'SYMBOL_DIFFERENT'],[{},'REPLAY_REVIEW']]){
  const result=gaps(wrap([a]),wrap([{...b,status:'MISSING',...change}]));
  assert.equal(result.details[0].reason,reason);
  assert.equal(result.summary.archiveWrite,false);
}
assert.throws(()=>gaps(wrap([a,a]),wrap([b])),/GAP_IDENTITY/);
assert.throws(()=>gaps(wrap([]),wrap([b])),/UNMATCHED_BROAD_PAIR/);
assert.throws(()=>gaps({...wrap([a]),details:[]},wrap([b])),/GAP_SCOPE/);
