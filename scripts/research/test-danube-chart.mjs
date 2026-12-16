import assert from 'node:assert/strict';
import {targets,inspectChart} from './danube-chart.mjs';
const now=new Date('2026-12-16T06:00Z');
const meta={instrumentType:'EQUITY',dataGranularity:'1d',symbol:'EBS.VI',exchangeName:'VIE',
  exchangeTimezoneName:'Europe/Vienna',currency:'EUR'};
const time=Date.parse('2026-12-14T23:00Z')/1000;
const quote={open:[11.123],close:[12.456],volume:[123]};
const run=(q={},m={},timestamp=[time])=>inspectChart('XWBO','AT0000652011',
  Buffer.from(JSON.stringify({chart:{result:[{meta:{...meta,...m},timestamp,
    indicators:{quote:[{...quote,...q}]}}]}})),now);
assert.equal(targets('XWBO').length,33);
assert.equal(targets('XBSE').length,79);
assert.throws(()=>inspectChart('XBSE','RO4Q0Z5RO1B6',Buffer.from('{}'),now),/CALENDAR/);
assert.throws(()=>inspectChart('XWBO','RO4Q0Z5RO1B6',Buffer.from('{}'),now),/UNSCREENED/);
assert.deepEqual(run().sessions.map(s=>s.state),['MISSING','SECONDARY_PAIR']);
assert.equal(run().storedPairs,0);
assert.ok(!JSON.stringify(run()).includes('11.123'));
for(const [q,state] of [[{close:[null]},'INCOMPLETE_PAIR'],[{low:[14]},'CONFLICT'],
  [{volume:[null]},'VOLUME_UNCONFIRMED'],[{volume:[0]},'ZERO_REVIEW']])
  assert.equal(run(q).sessions[1].state,state);
for(const m of [{symbol:'EBS.L'},{exchangeName:'LSE'},{currency:'USD'},{instrumentType:'ETF'},
  {dataGranularity:'1wk'},{exchangeTimezoneName:'UTC'}]) assert.throws(()=>run({},m));
assert.throws(()=>run({open:[]}),/ALIGNMENT/);
assert.throws(()=>run({}, {},[time-172800]),/SESSION/);
assert.equal(run({open:[1,1],close:[2,2],volume:[1,1]}, {},[time,time]).sessions[1].state,'DUPLICATE');
