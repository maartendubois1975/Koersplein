import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyBatch} from './verify-issuer-batch.mjs';
const row={market:'XLON',isin:'TEST',symbol:'ABC',unit:'GBX',segment:'AIM',kind:'ACTIVITY',
  newPairs:0,task:'CHECK_DAILY_SOURCE'};
const load=name=>({url:'https://example.org/'+name,bytes:Buffer.from(name)});
const proof=name=>({url:load(name).url,sha256:createHash('sha256').update(name).digest('hex')});
const page={...row,...proof('ABC'),primary:{...proof('ABCp'),symbol:'ABC',market:'AIM'}};
assert.deepEqual(verifyBatch([row],[page],load),{listings:1,files:2,storedPairs:0});
for(const change of [{unit:'GBP'},{symbol:'../ABC'},{newPairs:1},{segment:'OTHER'}])
  assert.throws(()=>verifyBatch([{...row,...change}],[page],load),/BATCH_BINDING|MISSING_DECLARATION/);
assert.throws(()=>verifyBatch([row,row],[page],load),/BATCH_BINDING/);
assert.throws(()=>verifyBatch([row],[{...page,primary:null}],load),/MISSING_DECLARATION/);
for(const change of [{url:'https://example.org/other'},{bytes:Buffer.from('other')}])
  assert.throws(()=>verifyBatch([row],[page],s=>({...load(s),...change})),/BATCH_CAPTURE/);
