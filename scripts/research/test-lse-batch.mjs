import assert from 'node:assert/strict';
import {batch} from './lse-batch.mjs';
const a={market:'XLON',mic:'XLON',isin:'A',symbol:'S',unit:'GBX',segment:'AIM',name:'Issuer',
  lei:'L',registry:'REGISTRY_MATCH',admitted:false,storedPairs:0,next:'VERIFY_ACTIVITY_AND_PRIMARY'};
const line={...a,status:'DATED_MATCH',sector:'Software',otherIsins:[],officialDailyPair:false};
const common={'ICB Industry':'Technology','Country of Incorporation':'UK'};
const share={...common,ISIN:'A',TIDM:'S','Issuer Name':'Issuer','Trading Currency':'GBX',
  'LSE Market':'AIM','ICB Super-Sector Name':'Technology'};
const company={...common,'Company Name':'Issuer',Market:'AIM','ICB Super-Sector':'Technology'};
const run=(row={},trade={},companies=[company],shares=[share])=>
  batch([{...a,...row}],[{...line,...trade}],[a],{shares,companies})[0];
assert.equal(run().queue,'REVIEW_ACTIVITY');
assert.equal(run().unitsPerCurrency,100);
assert.equal(run().admitted,false);
assert.equal(run({next:'CHECK_PRIMARY'}).queue,'EXISTING_DECISION');
assert.equal(run({}, {otherIsins:['B']}).queue,'LINE_REVIEW');
assert.equal(run({}, {sector:'Closed End Investments '}).queue,'VEHICLE_REVIEW');
assert.equal(run({}, {},[company,company]).queue,'ISSUER_REVIEW');
assert.equal(run({}, {},[{...company,'ICB Industry':'Banks'}]).queue,'CLASSIFICATION_REVIEW');
for(const change of [{unit:'GBP'},{segment:'MAIN MARKET'},{symbol:'X'},{isin:'B'},{mic:'XPAR'},
  {admitted:true},{storedPairs:1}]) assert.throws(()=>run(change),/BATCH_/);
assert.throws(()=>run({}, {},[company],[share,share]),/BATCH_IDENTITY/);
assert.throws(()=>run({}, {officialDailyPair:true}),/BATCH_CONTEXT/);
