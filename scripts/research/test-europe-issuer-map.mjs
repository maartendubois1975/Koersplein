import assert from 'node:assert/strict';
import {indexPairs,compareIssuers,summarize} from './europe-issuer-map.mjs';
import {entity,eventReview} from './issuer-event-review.mjs';

const isin='PLCPTRT00014',lei='259400JHH1S2I2S4O735',other='259400WFIRRZNDMWMZ82';
const ref={market:'XWAR',isin,lei},blank={market:'OTHER',originalIsin:isin};
const map=indexPairs([[isin,lei],[isin,lei]]);
assert.throws(()=>indexPairs([[isin,'invalid']]),/INVALID_PAIR/);
assert.throws(()=>indexPairs([['invalid',lei]]),/INVALID_PAIR/);
const check=(rows,current=map)=>compareIssuers(rows,map,current);
assert.deepEqual(check([ref,blank]).map(r=>r.status),['CORROBORATED','KNOWN_ELSEWHERE']);
assert.equal(check([blank])[0].status,'NEW_LINK');
assert.equal(check([ref],new Map())[0].status,'MAPPING_CHANGED');
assert.equal(check([ref],indexPairs([[isin,other],[isin,lei]]))[0].status,'AMBIGUOUS');
const conflict=check([ref,blank,{...ref,lei:other}]);
assert.ok(conflict.every(r=>r.status==='CONFLICT'));
assert.equal(summarize(conflict).uniqueConflicts,1);
assert.equal(summarize(conflict).uniqueAdditionalLinks,0);
assert.throws(()=>eventReview([],[],''),/IDENTITY/);
const record={meta:{goldenCopy:{publishDate:'2026-12-16'}},data:{id:lei,attributes:{
  lei,registration:{status:'ISSUED'},entity:{status:'ACTIVE',category:'GENERAL',legalName:{name:'Example'}}}}};
assert.equal(entity(record,lei),'Example');
assert.throws(()=>entity(record,other),/ENTITY/);
record.data.attributes.registration.status='LAPSED';
assert.throws(()=>entity(record,lei),/ENTITY/);
