import assert from 'node:assert/strict';
import {transitions} from './tape-transitions.mjs';
function input(day,mic){
  const listing=mic+':NO0010917719';
  const row={market:'XOSL',segment:'OSL',csvSha256:day.repeat(32),zipSha256:'a'.repeat(64),
    listings:1,pairs:0,review:0,noEligiblePrint:1,noReference:0,agree:0,differ:0,
    exceptions:[{listing,reason:'NO_ELIGIBLE_PRINT'}]};
  const summary={session:'2026-12-'+day,scope:'INTERNAL_DIAGNOSTIC',storedPairs:0,
    modelInput:false,publicationApproved:false,markets:[row]};
  return {summary,detail:{...summary,markets:[{...row,coverage:[{listing,status:'NO_ELIGIBLE_PRINT'}]}]}};
}
const run=(...inputs)=>transitions('XOSL',new Date('2026-12-18T17:04Z'),inputs);
const a=input('17','MERK'),b=input('18','MERK');
assert.equal(run(b,a).summary.counts['NO_ELIGIBLE_PRINT -> NO_ELIGIBLE_PRINT'],1);
assert.equal(run(a,b).summary.storedPairs,0);
assert.equal(run(a,input('18','XOSL')).rows.length,2);
assert.throws(()=>run(a,a),/INCOMPLETE_WINDOW/);
b.detail.markets[0].coverage[0].status='NO_REFERENCE';
assert.throws(()=>run(a,b),/COUNT_MISMATCH/);
