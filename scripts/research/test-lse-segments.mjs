import assert from 'node:assert/strict';
import {compare} from './lse-segments.mjs';
const company={'Company Name':'Example','Country of Incorporation':'UK',Market:'AIM '};
const s={ISIN:'GB0002634946',TIDM:'ABC','Issuer Name':'Example','Country of Incorporation':'UK',
  'Trading Currency':'GBX','LSE Market':'AIM','Market Segment Code':'ASQ1'};
const u={mic:'XLON',isin:s.ISIN,quoteUnit:'GBX',catalogSymbol:'ABC',lei:'example',next:'CHECK_SEGMENT_AND_PRIMARY'};
function run(shares,companies=[company]){
  return compare({shares,companies},[u]);
}
const [row]=run([s]).rows;
assert.deepEqual(row.checks,[]);
assert.equal(row.admitted,false);
assert.equal(row.unitsPerCurrency,100);
assert.equal(run([]).unmatched[0].reason,'ABSENT_FROM_SHARES_REPORT');
assert.equal(run([{...s,'Trading Currency':'GBP'}]).unmatched[0].reason,'LINE_CHANGED');
assert.equal(run([s,s]).rows.filter(r=>r.checks.includes('MULTIPLE_LINES')).length,2);
assert(run([s],[company,company]).rows[0].checks.includes('ISSUER_LIST_REVIEW'));
assert(run([{...s,'LSE Market':'ADMISSION TO TRADING ONLY'}]).rows[0].checks.includes('SPECIAL_MARKET'));
assert(run([{...s,ISIN:'GB0002634947'}]).rows[0].checks.includes('IDENTITY'));
assert.equal(run([{...s,TIDM:'B'}]).rows[0].lei,null);
