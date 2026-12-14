import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const proof=JSON.parse(readFileSync('research/admission/2026-12-14/newconnect-start.json'));
assert.equal(proof.mode,'RESEARCH_ONLY');
assert.deepEqual([proof.admitted,proof.archived,proof.confirmedNoTrade],[0,0,0]);
const {XNCO,STRT}=proof;
assert.equal(XNCO.registerRows,348);
assert.equal(Object.keys(XNCO.reports).length,241);
assert.equal(Object.keys(XNCO.checked).length,286);
const count={};
for(const dates of Object.values(XNCO.checked)){
  assert.equal(new Set(dates).size,dates.length);
  for(const day of dates){
    assert(XNCO.reports[day] && !XNCO.missingWeekdays.includes(day));
    count[day]=(count[day]??0)+1;
  }
}
for(const [day,report] of Object.entries(XNCO.reports)) assert.equal(count[day]??0,report.CHECKED??0);
assert.equal(Object.values(count).reduce((a,b)=>a+b),54396);
assert.equal(Object.values(STRT).filter(v=>v==='DELAYED_OPEN_LAST_ONLY').length,6);
assert.equal(Object.values(STRT).filter(v=>v==='ZERO_REPORTED').length,4);
execFileSync('python3',['-B','-c',`
import runpy
m=runpy.run_path('scripts/research/newconnect-start.py')
check=m['classify']
p=(10,9,11,10)
assert check(p,2,10,100)=='CHECKED'
assert check(p,0,0,0)=='ZERO_REPORTED'
assert check(p,0,None,0)=='VOLUME_REVIEW'
assert check(p,1,1.5,15)=='VOLUME_REVIEW'
assert check(p,0,10,100)=='TRADE_REVIEW'
assert check((10,9,11,12),2,10,100)=='PRICE_REVIEW'
assert check(p,2,10,200)=='TURNOVER_REVIEW'
assert m['valid']('PLESLTN00010') and not m['valid']('PLESLTN00011')
row=[None]*26
row[8]='PLESLTN00010'
row[11]='OTHER'
assert m['screen'](row,{'PLESLTN00010':('4MB','4MOBILITY')},set())=='IDENTITY_REVIEW'
`]);
console.log('NewConnect daily reconciliation and START exclusions PASS');
