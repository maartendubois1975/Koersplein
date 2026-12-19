import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {checkEurope,reconcile} from './europe-pair-check.mjs';

const {summary,details}=await checkEurope(new Date('2026-12-19T15:00Z'));
const {markets}=summary;
assert.equal(Object.keys(markets).length,31);
assert.equal(summary.collectionAuthorized,false);
assert.equal(summary.newPairs,0);
for(const mic of ['XLON','XLUX']) assert.equal(markets[mic].calendar,'PARTIAL_RESEARCH_ONLY');
assert.deepEqual(markets.XBSE.sessions,[]);
assert.equal(markets.XMIL.sessions.at(-1).candidate,'BLOCKED');
for(const row of details) assert.deepEqual(Object.keys(row),['market','date','listing','symbol','status']);

const date='2026-12-18';
const read=file=>JSON.parse(readFileSync(file));
const snapshot=read('data/daily-sessions/XAMS/'+date+'.json');
const catalog=await loadCompanyCatalog('XAMS');
const key=details.find(x=>x.market==='XAMS'&&x.date===date&&x.status==='VERIFIED').listing;
function changed(mutate){
  return reconcile(catalog,date,snapshot,id=>{
    if(id!==key) return null;
    const history=read('data/history/'+id+'.json');
    mutate(history,history.bars.find(b=>b.date===date));
    return history;
  }).details.find(x=>x.listing===key).status;
}
assert.equal(changed(()=>{}),'VERIFIED');
assert.equal(changed((h,b)=>b.close++),'PRICE_CONFLICT');
assert.equal(changed((h,b)=>b.volume++),'VOLUME_CONFLICT');
assert.equal(changed((h,b)=>h.bars.push(b)),'DUPLICATE_BAR');
assert.equal(changed(h=>h.instrument.mic='XPAR'),'ARCHIVE_IDENTITY');
assert.equal(changed(h=>h.instrument.currency=''),'ARCHIVE_CURRENCY');
assert.equal(reconcile(catalog,date,null,()=>null).counts.MISSING_FILE,catalog.shares.length);
assert.throws(()=>reconcile({...catalog,shares:[catalog.shares[0],catalog.shares[0]]},date,null,()=>null),/PAIR_IDENTITY/);
