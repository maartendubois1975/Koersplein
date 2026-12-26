import assert from 'node:assert/strict';
import {products,missingRights,preflight,inspectPrivateEnvelope} from './business-rights.mjs';
const routes=products();
assert.equal(new Set(routes.map(r=>r.mic)).size,31);
assert.equal(routes.filter(r=>r.product==='DELAYED_EQUITIES').length,7);
assert.equal(new Set(routes.map(r=>r.mic+'/'+r.product)).size,routes.length);
const day='2026-12-15',today='2026-12-16';
const tape=routes.find(r=>r.mic==='XMIL'&&r.product==='DELAYED_EQUITIES');
const grant={...tape,holder:'Koersplein',free:true,decision:'APPROVED',reviewed:today,
  evidenceId:'TEST-ONLY',sha256:'a'.repeat(64),from:today,until:'2027-01-01',dataFrom:day,dataUntil:day,
  rights:{automatedAccess:true,businessRetention:true,internalResearch:true,modelUse:true,commercialDerivedOutput:true}};
const missing=(action,entry=grant)=>missingRights(tape,action,day,today,[entry]);
assert.deepEqual(missing('archive'),[]);
assert.deepEqual(missing('sellForecasts'),[]);
assert.deepEqual(missing('displayQuotes'),['publicDisplay']);
assert.deepEqual(missing('transfer'),['archiveTransfer','licenceAssignment']);
for(const patch of [{free:false},{source:'other'},{decision:'REVOKED'},{mic:'XAMS'},{sha256:''},
  {product:'dailySources:euronext-live'},{dataFrom:today},{until:day},{reviewed:'2027-01-01'}])
  assert.ok(missing('archive',{...grant,...patch}).length);
assert.ok(missingRights(tape,'model',day,today,[grant,grant]).length);
assert.throws(()=>missing('unknown'));
assert.throws(()=>preflight('XMAL','DELAYED_EQUITIES',day));
assert.throws(()=>inspectPrivateEnvelope('XMIL',tape.product,day),/BUSINESS_RESEARCH_BLOCKED/);
assert.equal(preflight('XMIL','dailySources:euronext-live',day).terms,null);
assert.equal(preflight('XMIL',tape.product,day).terms.product,tape.product);
const delayedPse=preflight('XPRA','PSE_PL',day);
assert.notEqual(delayedPse.source,preflight('XPRA','PSE_LIST',day).source);
assert.deepEqual(delayedPse.missing.archive,['automatedAccess','businessRetention']);
