import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from './closing-evidence.mjs';
import { timeline } from './segment-year.mjs';
const raw=await readFile('research/admission/2026-12-13/closing-evidence.json');
assert.equal(createHash('sha256').update(raw).digest('hex'),'dc89860b6d2ecf8f5fbc2088bc350c3c01a03497df0744eb89bbd387137920c2');
const {results}=JSON.parse(raw);
assert.equal(results.length,7);
assert.deepEqual(results.filter(r=>!r.closeEqualsLast).map(r=>r.symbol),['TLM']);
assert.ok(results.every(r=>r.officialLastAmongCandidates && !r.executionOrderKnown));
const trade={lastCandidatePrices:[1,2],high:2,low:1,totalVolume:2,bookVolume:2,
  offBookVolume:0,darkVolume:0,unclassifiedVolume:0,modifications:0};
const row={high:2,low:1,volume:2,lastTradePrice:1,close:1.5};
assert.equal(resolve(trade,row).closeAmongCandidates,false);
assert.deepEqual(resolve(trade,row),resolve({...trade,lastCandidatePrices:[2,1]},row));
assert.throws(()=>resolve(trade,{...row,lastTradePrice:1.5}),/CLOSE_TAPE/);
assert.throws(()=>resolve(trade,{...row,volume:3}),/CLOSE_TAPE/);
const day={...row,date:'2026-12-11',open:1};
const review=rows=>timeline(rows,'EXGM','2026-12-10','2026-12-12');
assert.throws(()=>review([day,day]),/SEGMENT_DATE/);
assert.throws(()=>review([{...day,date:'2026-12-12'}]),/CLOSED_TRADE/);
assert.equal(review([day]).sessions[0].status,'MISSING');
const report=JSON.parse(await readFile('research/admission/2026-12-13/segment-year.json'));
assert.equal(report.importAllowed,false);
const young=report.output.filter(r=>r.withinYear);
assert.deepEqual(young.map(r=>[r.symbol,r.coverage.count,r.coverage.positiveInRange,r.coverage.missing]),
  [['TLM',249,127,[]],['ALMS',120,120,[]],['OMG',53,20,[]]]);
const windows=young.flatMap(r=>r.windows);
assert.equal(windows.length,35);
assert.equal(windows.filter(w=>w.bothPositive).length,23);
for(const w of windows){
  const day=report.events.find(e=>e.id===w.id).available_at.slice(0,10);
  assert.ok(w.before.date<day && w.after.date>day);
}
console.log('Closing evidence PASS');
