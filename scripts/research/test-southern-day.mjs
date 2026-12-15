import assert from 'node:assert/strict';
import {madridDay,sofiaDay,review,sourcePlan} from '../history/southern-day-review.mjs';
import {candidateCollectionMarkets,europeAdmissionPlan} from '../history/europe-admission.mjs';
const date='2026-12-14';
const madrid={primaryMic:'XMAD',currency:'EUR',operatingCompanyStatus:'VERIFIED_OPERATING',isin:'ES0105025003',symbol:'MRL'};
const row={date:'20261214',low:10,high:12,last:11,close:11,volume:2,turnover:22};
const payload={details:{tradingSystem:'SIBE',isin:madrid.isin,ticker:'MRL'},
  params:{type:'V',isin:madrid.isin,from:row.date,to:row.date},totalResults:1,hasMoreResults:false,data:[row]};
const check=patch=>madridDay(madrid,{...payload,...patch},date);
assert.equal(check({}),'CLOSE_ONLY');
assert.equal(check({data:[],totalResults:0}),'MISSING');
assert.equal(check({data:[{...row,volume:0,turnover:0}]}),'ZERO_REPORTED');
assert.throws(()=>check({details:{...payload.details,ticker:'BAD'}}),/IDENTITY/);
assert.throws(()=>check({data:[row,row],totalResults:2}),/SCOPE/);
assert.throws(()=>check({data:[{...row,date:'20261211'}]}),/DATE/);
assert.throws(()=>check({hasMoreResults:true}),/SCOPE/);
const share={mic:'XBUL',symbol:'BSE',currency:'EUR',isin:'BG1100016978'};
const segment='Premium Equities Segment';
const profile={1:{result:{data:Object.entries({'BSE Code':share.symbol,'ISIN Code':share.isin,
  'Security Type':'shares','Market':'BSE Main Market','Trading currency':'EUR','Market segment':segment})}}};
const chart={s:'ok',t:[1797206400],o:[10],h:[12],l:[9],c:[11],v:[100]};
const session={segment,currency:'EUR',volume:100,high:12,low:9,last:11,closePrice:8};
const run=(patch={},change={})=>sofiaDay(share,profile,{...chart,...patch},new Map([['BSE',{...session,...change}]]),date);
assert.equal(run(),'CHART_PAIR_LAST_MATCH');
assert.equal(run({s:'no_data'}),'CHART_MISSING');
assert.equal(run({v:[0]}),'VOLUME_UNCONFIRMED');
assert.equal(run({},{volume:101}),'VOLUME_CONFLICT');
assert.equal(run({},{last:12}),'PRICE_CONFLICT');
assert.throws(()=>run({t:[1797292800]}),/DATE/);
assert.throws(()=>run({},{currency:'BGN'}),/SEGMENT/);
assert.throws(()=>run({o:[20]}),/PRICE/);
assert.throws(()=>sofiaDay({...share,symbol:'WRONG'},profile,chart,new Map(),date),/identity/);
for (const mic of ['XMAD','XBUL']) {
  const plan=structuredClone(europeAdmissionPlan);
  const target=plan.markets.find(m=>m.mic===mic);
  assert.equal(target.collectEnabled,false);
  target.daySource='https://invalid.example';
  assert.throws(()=>candidateCollectionMarkets(plan),/DAY_SOURCE_MISMATCH/);
}
const empty=await review('/missing-kp-south',date);
assert.equal(empty.markets.XBUL.blocked,'SESSION_UNVERIFIED');
assert.ok(empty.markets.XMAD.counts.SOURCE_REVIEW>0);
assert.equal(empty.storedPairs,0);
const requests=await sourcePlan(date);
assert.equal(requests.length,190);
assert.equal(requests.find(r=>r.file==='session.json').post['sessionresults_1[parameters][sessdate]'],date);
assert.ok(requests.find(r=>r.file==='chart-BSE').url.includes('from=1797206400&to=1797292800'));
assert.equal(requests.filter(r=>r.url.includes('from=20261214&to=20261214')).length,108);
