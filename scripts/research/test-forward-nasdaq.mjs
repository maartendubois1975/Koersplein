import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {fixture} from './fixture-baltic.mjs';
import {currencies,orderBooks,inspectWide} from './nordic-wide.mjs';
import {balticBatch} from './baltic-wide.mjs';
import {forwardSessions} from './forward-sessions.mjs';

const now=new Date('2026-12-30T12:00Z');
mock.timers.enable({apis:['Date'],now:now.getTime()});
const dates=['2026-12-21','2026-12-22','2026-12-23'];
const packets=Object.fromEntries(dates.map(d=>['BALT@'+d,fixture(d)]));
const inputs={};
for(const [mic,currency] of Object.entries(currencies)){
  const {books}=orderBooks(mic);
  const rows=dates.flatMap(date=>Array.from(books.values(),x=>({
    date,mic:x.market,symbol:x.symbol,book:x.book,isin:x.isin,segment:x.segment,
    currency,kind:'OFFICIAL_DAY',open:'11.327',close:'12.387',volume:'100'
  })));
  rows.push({...rows[0],book:'UNKNOWN'});
  inputs[mic]=Buffer.from(JSON.stringify(rows));
  assert.throws(()=>inspectWide(mic,inputs[mic],now),/SESSION_SCOPE/);
}
const first=packets['BALT@'+dates[0]];
assert.throws(()=>balticBatch(dates[0],first.bytes,first.record,now),/BALTIC_SESSION/);
const result=await forwardSessions(now,packets,inputs);
assert.deepEqual(result.rejected,[]);
assert.equal(result.newPairs,0);
assert.doesNotMatch(JSON.stringify(result),/11\.327|12\.387/);
for(const mic of [...Object.keys(inputs),'XTAL','XLIT','XRIS']){
  const days=result.markets[mic].sessions.filter(s=>s.status==='UNARCHIVED');
  assert.deepEqual(days.map(d=>d.date),dates.toReversed());
  if(inputs[mic])assert.deepEqual(days.map(d=>d.unbound),[0,0,1]);
  assert.ok(days.every(d=>d.inventory&&d.sha256));
}
first.bytes.fill(0);
inputs.XSTO=Buffer.from('[{"date":"2026-12-25"}]');
const broken=await forwardSessions(now,packets,inputs);
assert.deepEqual(broken.rejected.map(r=>r.id),['BALT@2026-12-21','XSTO']);
assert.deepEqual(broken.markets.XHEL,result.markets.XHEL);
assert.equal(broken.markets.XTAL.sessions.filter(d=>d.status==='UNARCHIVED').length,2);
mock.timers.reset();
