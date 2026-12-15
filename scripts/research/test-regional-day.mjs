import assert from 'node:assert/strict';
import {checkDay,review} from '../history/regional-day-review.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {candidateCollectionMarkets,europeAdmissionPlan} from '../history/europe-admission.mjs';

const day='2026-12-14';
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
for (const [mic,isin,symbol,segment] of [['XZAG','HRADPLRA0006','ADPL','RP'],['XLJU','SI0031103805','CICG','A']]) {
  const shares=[{mic,isin,symbol,currency:'EUR'}];
  const row=[day,mic,segment,symbol,isin,'CT',10,13,9,12,day,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR'];
  const run=(values,now)=>checkDay(header+'\n'+values.join(','),mic,day,shares,now).decisions[isin];
  assert.equal(run(row),'CHECKED');
  assert.equal(run(row.with(12,'')),'VOLUME_UNVERIFIED');
  assert.equal(run(row.with(13,2000)),'TURNOVER_REVIEW');
  assert.equal(run(row.with(16,'USD')),'CURRENCY_REVIEW');
  assert.equal(run(row.with(3,'OTHER')),'SYMBOL_REVIEW');
  assert.equal(run(row.with(11,0).with(12,0).with(13,0)),'ZERO_REPORTED');
  assert.equal(run(row.with(10,'2026-12-11')),'TRADE_UNVERIFIED');
  assert.throws(()=>run(row,new Date(day+'T13:00Z')),/NOT_CLOSED/);
  assert.throws(()=>run(row.with(0,'2026-12-11')),/MISMATCH/);
  assert.throws(()=>checkDay(header.replace('turnover,','volume,')+'\n'+row,mic,day,shares),/SCHEMA/);
  assert.throws(()=>checkDay([header,row,row].join('\n'),mic,day,shares));
  assert.equal(sessionCalendar(mic,'2026-11-18').open,mic==='XLJU');
  assert.equal(sessionCalendar(mic,'2027-02-08').open,mic==='XZAG');
  assert.equal(sessionCalendar(mic,'2027-03-26').open,false);
  assert.throws(()=>sessionCalendar(mic,'2028-01-04'),/YEAR/);
  const plan=structuredClone(europeAdmissionPlan);
  plan.markets.find(m=>m.mic===mic).daySource='https://invalid.example';
  assert.throws(()=>candidateCollectionMarkets(plan),/REGIONAL_SOURCE/);
}
const missing=await review('/missing-regional-input',[day,'2026-12-25']);
assert.equal(missing.markets.XLJU[day].blocked,'SOURCE_REVIEW');
assert.equal(missing.markets.XZAG['2026-12-25'].status,'MARKET_CLOSED');
assert.equal(missing.storedPairs,0);
await assert.rejects(review('.', [day,day]),/SESSION_SCOPE/);
