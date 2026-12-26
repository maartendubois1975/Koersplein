import assert from 'node:assert/strict';
import {build,render,units} from './internal-board.mjs';
const date='2026-12-18';
const id={isin:'DE0007164600',mic:'XETR',symbol:'TEST',storageKey:'XETR:DE0007164600'};
const instrument={...id,currency:'EUR'};
assert.equal(units(id,instrument,instrument,date),'SAME_CURRENCY');
assert.equal(units(id,null,instrument,date),'NO_SNAPSHOT');
assert.equal(units(id,{...instrument,currency:'USD'},instrument,date),'UNIT_REVIEW');
for(const change of [{mic:'XFRA'},{symbol:'OTHER'},{isin:'OTHER'}])
  assert.equal(units(id,{...instrument,...change},instrument,date),'IDENTITY_REVIEW');
const data=await build(new Date('2026-12-20T12:00Z'));
assert.equal(data.markets.length,31);
assert.equal(data.newPairs,0);
const pairs=data.rows.filter(r=>r.status==='VERIFIED');
assert.ok(pairs.length>0);
for(const row of pairs) assert.match(data.files[row.market+'/'+row.date+'.json'],/^[a-f0-9]{64}$/);
assert.doesNotMatch(JSON.stringify(data),/"(bar|open|close|volume|high|low|price)":/);
assert.ok(!render({name:'</script><img>'}).includes('</script><img>'));
assert.equal(new Set(data.rows.map(r=>r.market)).size,31);
for(const row of data.rows.filter(r=>!r.date))assert.equal(row.status,'CALENDAR_BLOCKED');
import {archiveDays} from './internal-board.mjs';
assert.deepEqual(archiveDays('XAMS','2026-12-15',['2026-12-11.json','2026-12-16.json']),
 ['2026-12-11','2026-12-14','2026-12-15']);
assert.throws(()=>archiveDays('XAMS',date,['2026-12-12.json']),/BOARD_CLOSED/);
assert.throws(()=>archiveDays('XAMS','2026-12-19',[]),/BOARD_DATE/);
assert.ok(pairs.some(r=>r.date<'2026-12-17'));
assert.ok(pairs.every(r=>r.date<=date));
assert.equal(new Set(pairs.map(r=>[r.market,r.date,r.mic,r.isin].join('/'))).size,pairs.length);
import {checkChart} from './internal-board.mjs';
const meta={...instrument,records:1,through:date};
const chart={instrument,coverage:{recordCount:1,firstDate:date,lastDate:date},
  bars:[{date,open:2,close:3,high:4,low:1,volume:15}]};
assert.equal(checkChart(chart,meta).usable,1);
for(const patch of [{mic:'XFRA'},{symbol:'OTHER'},{isin:'BAD'},{currency:'USD'}])
  assert.throws(()=>checkChart(chart,{...meta,...patch}),/IDENTITY/);
assert.throws(()=>checkChart(chart,{...meta,through:'2026-01-01'}),/SCOPE/);
assert.throws(()=>checkChart({...chart,bars:[...chart.bars,...chart.bars],coverage:{...chart.coverage,recordCount:2}},
  {...meta,records:2}),/ORDER/);
chart.bars[0].volume=0;
assert.equal(checkChart(chart,meta).noVolume,1);
chart.bars[0].close=5;
assert.equal(checkChart(chart,meta).invalid,1);
assert.ok(data.charts.length>0&&data.charts.every(c=>c.records===c.usable+c.noVolume+c.invalid));
import {coverage} from './internal-board.mjs';
assert.equal(new Set(data.coverage.map(s=>s.market)).size,31);
for(const s of data.coverage){
  assert.ok(s.total>0);
  assert.equal(s.total,s.pairs+s.noTrades+s.absent+s.review);
  assert.equal(s.pairs,pairs.filter(p=>p.market===s.market&&p.date===s.date).length);
}
const plan={TEST:{sessions:[{date:'old'},{date:'a'},{date:'b'}]}};
const sample=['VERIFIED','NO_TRADES','NOT_LISTED','ZERO_VOLUME_REVIEW','MISSING'].map(status=>({market:'TEST',date:'b',status}));
const result=coverage([...sample,{...sample[0],date:'old'}],plan);
assert.equal(result.length,2);
assert.deepEqual(result[0],{market:'TEST',date:'b',pairs:1,total:5,noTrades:1,absent:1,review:2});
console.log(data.coverage.length,data.coverage.reduce((n,s)=>n+s.pairs,0),data.coverage.filter(s=>s.pairs).length);
