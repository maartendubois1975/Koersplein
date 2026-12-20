import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classifyTiming,coverage,segmentProgress} from './selection-coverage.mjs';
import {digest} from './verify-session-history.mjs';
const date='2026-12-18';
for(const [observed,expected] of [[null,'NO_EVIDENCE'],['2026-12-17','EARLIER'],
  [date,'SAME_DAY_UNCONFIRMED'],['2026-12-19','LATER']])
  assert.equal(classifyTiming(observed,date),expected);
for(const bad of ['2026-02-29','18/12/2026',true])
  assert.throws(()=>classifyTiming(bad,date),/INVALID_OBSERVATION/);
assert.throws(()=>coverage([],[]),/SELECTION_INPUT/);
const read=file=>JSON.parse(readFileSync(file));
const summary=read('research/admission/2026-12-20/selection-coverage.json');
assert.equal(summary.collectionAuthorized,false);
assert.equal(summary.publicationApproved,false);
for(const [mic,count] of Object.entries({XLON:1530,XSWX:465,XPRA:30})){
  const m=summary.markets[mic];
  assert.equal(m.lines,count);
  assert.equal(m.newPairs,0);
  assert.equal(m.sessions.length,2);
  for(const s of m.sessions){
    for(const counts of [s.timing,s.comparison])
      assert.equal(Object.values(counts).reduce((a,b)=>a+b),count);
    if(mic!=='XPRA') assert.equal(s.comparison.NOT_COLLECTED,count);
  }
}
if(process.argv.length===4){
  const rows=read(process.argv[2]),lines=read(process.argv[3]);
  const result=coverage(rows,lines);
  assert.deepEqual(result.summary,summary);
  assert.equal(digest(result.details),summary.detailsSha256);
  assert.equal(result.details.length,2025);
  assert.throws(()=>coverage(rows.toReversed(),lines),/SELECTION_INPUT/);
  assert.throws(()=>coverage(rows,lines.slice(1)),/SELECTION_INPUT/);
}

const source='CHECK_DAILY_SOURCE',blocked='CHECK_LINE_CONTEXT';
assert.deepEqual(segmentProgress([
  {segment:'AIM',pending:[source,blocked],observed:date},
  {segment:'AIM',pending:[source]}, {segment:null,pending:[]}
]),[
  {segment:'AIM',lines:2,withEvidence:1,nextChecks:{[blocked]:1,[source]:1}},
  {segment:null,lines:1,withEvidence:0,nextChecks:{NO_PENDING_CHECK:1}}
]);
assert.throws(()=>segmentProgress([{pending:[null]}]),/INVALID_PENDING/);
for(const market of Object.values(summary.markets)){
  assert.equal(market.segments.reduce((sum,s)=>sum+s.lines,0),market.lines);
  for(const s of market.segments)
    assert.equal(Object.values(s.nextChecks).reduce((a,b)=>a+b,0),s.lines);
}
