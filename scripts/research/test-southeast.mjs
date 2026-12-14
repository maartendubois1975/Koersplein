import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {zagreb,sofia,chart,previousClose} from './southeast.mjs';

const date='2026-12-11', isin='HRADPLRA0006';
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,security_class,security_type,price_currency';
const line=[date,'XZAG','RP','ADPL',isin,'CT',2,3,1,2,date,1,10,'EQTY','ORD-SHARE','EUR'].join(',');
const parse=(...rows)=>zagreb([header,...rows].join('\n'),date).get(isin).status;
assert.equal(parse(line,line.replace(',CT,',',BLOCK,')),'CHECKED');
assert.throws(()=>parse(line,line));
assert.throws(()=>parse(line.replace(date,'2026-12-10')));
assert.equal(parse(line.replace(',1,10,',',0,0,')),'ZERO_REPORTED');
assert.equal(parse(line.replace(',1,10,',',0,,')),'VOLUME_UNVERIFIED');
assert.equal(parse(line.replace(',2,3,',',4,3,')),'PRICE_UNVERIFIED');
const share={symbol:'SFA',isin:'BG11SOSOBT18',currency:'EUR'};
const profile=segment=>({1:{result:{data:Object.entries({'BSE Code':share.symbol,'ISIN Code':share.isin,
  'Security Type':'shares','Trading currency':'EUR',Market:'BSE Main Market','Market segment':segment})}}});
assert.equal(sofia(profile('Premium Equities Segment'),share),true);
assert.equal(sofia(profile('Special Purpose Vehicles Segment'),share),false);
assert.throws(()=>sofia(profile('Standard Equities Segment'),{...share,symbol:'OTHER'}));
const bar={s:'ok',t:[Date.parse(date)/1000],o:[1],h:[2],l:[1],c:[2],v:[1]};
assert.equal(chart(bar)[date],'CHECKED');
assert.equal(chart({...bar,v:[null]})[date],'VOLUME_UNVERIFIED');
assert.throws(()=>chart({...bar,t:[...bar.t,...bar.t]}));
assert.equal(previousClose({lastclosedate:1796943600000,lastclose:1}),date);
assert.equal(previousClose({lastclosedate:Date.parse('2026-08-20'),lastclose:1}),null);
const proof=JSON.parse(await readFile('research/admission/2026-12-14/southeast.json'));
assert.equal(proof.archiveAllowed,false);
assert.equal(proof.publication,false);
assert.equal(proof.sources.length,304);
assert.equal(proof.markets.XBSE.review.length,0);
assert.equal(Object.keys(proof.markets.XBUD.previousCloseOnly).length,21);
for (const [mic,count] of [['XBUL',6084],['XZAG',2948]]) {
  const m=proof.markets[mic];
  assert.equal(m.counts.CHECKED,count);
  assert.equal(Object.values(m.history).reduce((sum,[n])=>sum+n,0),count);
  assert.ok(m.review.every(id=>m.history[id]));
}
console.log('Southeast Europe session checks passed');
