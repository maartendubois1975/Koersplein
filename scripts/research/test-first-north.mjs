import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {screen,review,observation} from './first-north.mjs';

const r={fullName:'Aallon Group Oyj',symbol:'AALLON',isin:'FI4000369608',assetClass:'SHARES',
  orderbookId:'TX3004664',sector:'Industrials',currency:'EUR',micCode:''};
const page={status:{rCode:200,timestamp:'2026-12-14T22:00:00Z'},
  data:{pagination:{page:1,totalPages:1,total:1},instrumentListing:{rows:[r]}}};
const [row]=screen(page,'HEL');
const cal={XHEL:{2026:{closed:['2026-12-25'],halfDays:[]}}};
const check=(rows,known=[])=>review(rows,new Set(known),new Set(),cal)[0];
assert.deepEqual(check([row]).flags,[]);
assert.equal(check([row]).segmentConfirmed,false);
assert(check([row,row]).flags.includes('BOOK_CONFLICT'));
assert(check([row],[row.isin]).flags.includes('MULTIPLE_LISTINGS'));
assert(check([{...row,isin:'FI4000369609'}]).flags.includes('INVALID_ISIN'));
assert(check([{...row,sector:'Financials'}]).flags.includes('ACTIVITY_REVIEW'));
for (const patch of [{micCode:'XCSE'},{assetClass:'ETF'},{orderbookId:''}]) {
  page.data.instrumentListing.rows=[{...r,...patch}];
  assert.throws(()=>screen(page,'HEL'),/INSTRUMENT/);
}
page.data.pagination.total++;
assert.throws(()=>screen(page,'HEL'),/INCOMPLETE/);
for (const [volume,state] of [['','UNKNOWN'],['1,2','UNKNOWN'],['0','ZERO_REPORTED'],['3,805','POSITIVE_REPORTED']]) {
  const result=observation({...row,volume},cal);
  assert.equal(result.volumeState,state);
  assert.equal(result.confirmedNoTrade,false);
}
for (const date of ['2026-12-25','2026-12-13','2026-02-30','2027-01-04'])
  assert.equal(observation({...row,lastTradedDate:date,asOf:'2026-12-31'},cal).state,'CHECK_DATE');
const report=JSON.parse(await readFile('research/admission/2026-12-14/first-north.json'));
assert.equal(report.admitted+report.archived,0);
assert.equal(report.publication,false);
assert.deepEqual(report.worklist.map(m=>m.listed),[50,27,326,5]);
for (const m of report.worklist) {
  assert.equal(m.observations.length+m.repairs.length,m.listed);
  assert(m.observations.concat(m.repairs).every(x=>x.state==='UNDATED' && !x.segmentConfirmed));
}
