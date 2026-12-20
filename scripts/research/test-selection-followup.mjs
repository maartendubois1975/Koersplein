import assert from 'node:assert/strict';
import {followup,repairDelta} from './selection-followup.mjs';

const row={market:'XLON',mic:'XLON',isin:'TEST',symbol:'ABC',segment:'AIM',unit:'GBX',
  proof:{observed:'2026-12-17'},storedPairs:0,admitted:false};
const day={session:'2026-12-18',products:[{missingForCollection:[],missingForArchive:['storage']}]};
function snapshot(rows=[row],sessions=[day]){
  return {rows,lines:rows.filter(r=>r.market==='XLON'),
    decisions:rows.map(r=>({...r,flags:[],next:'CHECK_DAILY_SOURCE'})),
    sessions:{markets:{XLON:{sessions},XSWX:{sessions:[]}}}};
}
const base=snapshot();
assert.deepEqual(followup(base,base).sources,[]);
const added=followup(snapshot([]),base);
assert.equal(added.sources[0].rightsBlocked,true);
assert.equal(added.sources[0].collectionAuthorized,false);
assert.equal(added.changes[0].status,'NEW');
assert.equal(followup(base,snapshot([])).changes[0].status,'ABSENT_FROM_SNAPSHOT');
for(const change of [{unit:'GBP'},{segment:'OTHER'},{symbol:'XYZ'},{isin:'OTHER'}])
  assert.deepEqual(followup(base,snapshot([{...row,...change}])).changes.map(x=>x.status),
    ['NEW','ABSENT_FROM_SNAPSHOT']);
const swiss={...row,market:'XSWX',mic:'XSWX',unit:'CHF'};
assert.deepEqual(followup(snapshot([swiss,row]),snapshot([row,swiss])).changes,[]);
assert.throws(()=>followup(base,snapshot([row,row])),/HISTORY/);
assert.throws(()=>followup(base,snapshot([{...row,admitted:true}])),/IDENTITY/);
assert.throws(()=>followup(base,{...base,lines:[]}),/HISTORY/);
assert.equal(followup(base,snapshot([{...row,lei:'changed'}])).changes[0].status,'RECHECK');
assert.equal(followup(base,snapshot([row],[day,{...day,session:'2026-12-21'}])).sources[0].reason,'NEW_SESSION');
const changed=followup(base,snapshot([row],[{...day,products:[{missingForCollection:[],missingForArchive:[]}]}]));
assert.equal(changed.sources[0].reason,'SOURCE_CHANGED');
assert.equal(changed.sources[0].collectionAuthorized,false);
const gap={market:'XPAR',listing:'ALXP:TEST',date:'2026-12-17',status:'MISSING'};
assert.deepEqual(repairDelta([gap],[gap]),[]);
assert.equal(repairDelta([gap],[{...gap,status:'CONFLICT'}]).length,1);
assert.throws(()=>repairDelta([],[gap,gap]),/DUPLICATE_REPAIR/);
