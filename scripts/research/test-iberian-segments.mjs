import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compare,observation,reconcile} from './iberian-segments.mjs';
const proof=JSON.parse(readFileSync('research/admission/2026-12-14/iberian-segments.json'));
assert.deepEqual([proof.mode,proof.admitted,proof.archived],['RESEARCH_ONLY',0,0]);
const {GROW,SCLE,ENXL}=proof.markets;
for(const [market,n,days] of [[GROW,42,32076],[SCLE,5,240]]) {
  const series=Object.values(market.series);
  assert.equal(series.filter(s=>s.checked.length).length,n);
  assert.equal(series.flatMap(s=>s.checked).length,days);
  for(const s of series) assert.equal(new Set(s.checked).size,s.checked.length);
}
assert.equal(ENXL.pending.filter(r=>r.matched).length,10);
const totals=Object.values(proof.archives).flatMap(a=>Object.values(a.segments));
assert.equal(totals.reduce((sum,s)=>sum+(s.counts.MATCH??0),0),15912);
assert(!totals.some(s=>s.counts.CONFLICT||s.counts.MISSING_BAR));
const row={date:'20261211',last:9,low:8,high:11,close:10,turnover:100,volume:10};
assert.equal(observation(row),'RANGE_LAST_CLOSE');
for(const [delta,reason] of [[{close:13},'REFERENCE_REVIEW'],[{volume:null},'VOLUME_UNKNOWN'],
  [{turnover:20},'TURNOVER_REVIEW'],[{volume:0,turnover:0},'ZERO_REPORTED'],[{last:12},'PRICE_REVIEW']])
  assert.equal(observation({...row,...delta}),reason);
const s={isin:'ES0156303002',companyKey:'56303',tradingSystem:'MTF',mtfSegment:'BMEGrowth'};
const b={...s,mainShareISIN:s.isin,listed:true};
const h={details:{...s,ticker:'IKM'},params:{isin:s.isin,type:'V',from:'20211214',to:'20261213'},data:[row],totalResults:1,hasMoreResults:false};
assert.deepEqual(reconcile(s,b,h).checked,['2026-12-11']);
assert.throws(()=>reconcile(s,{...b,mtfSegment:'BMEScaleUp'},h),/IDENTITY/);
assert.throws(()=>reconcile(s,b,{...h,totalResults:2,data:[row,row]}),/DATE/);
assert.throws(()=>reconcile(s,b,{...h,hasMoreResults:true}),/SCOPE/);
const bar={open:9,high:10,low:8,close:9,volume:3};
assert.equal(compare({status:'TRADED',bar},[]),'MISSING_BAR');
assert.equal(compare({status:'TRADED',bar},[{...bar,volume:4}]),'CONFLICT');
assert.equal(compare({status:'NO_TRADES'},[bar]),'NO_TRADE_CONFLICT');
assert.equal(compare({status:'NO_TRADES'},[]),'NO_TRADE_REVIEW');
console.log('Iberian segment and archive reconciliation PASS');
