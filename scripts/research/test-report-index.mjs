import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectIndex,groups} from './nasdaq-report-index.mjs';
import {segmentReport,segmentStatus} from './prague-segments.mjs';
import {preflight} from './business-rights.mjs';

const now=new Date('2026-12-16T04:59Z');
const load=file=>JSON.parse(readFileSync('research/admission/2026-12-16/'+file+'.json'));
for(const [group,{prefix,markets}] of Object.entries(groups)) {
  const file=prefix+'-posttrade-2026-12-15';
  const run=reports=>inspectIndex(group,JSON.stringify({message:null,reports}),now);
  const proof=load(group+'-index');
  assert.equal(proof.files,924);
  assert.equal(proof.downloadedTrades,0);
  for(const mic of markets) {
    const [first,last]=proof.sessions[mic];
    assert.equal(first.status,'NOT_IN_INDEX');
    assert.equal(last.minutes,923);
    assert.equal(last.interiorGaps,0);
    const check=preflight(mic,'NASDAQ_POST_'+group,last.date);
    assert.equal(check.terms.terms,check.source);
    for(const rights of Object.values(check.missing)) assert.ok(rights.length);
  }
  const day=run([file+'T0702',file,file+'T0700']).sessions[markets[0]][1];
  assert.equal(day.minutes,2);
  assert.equal(day.interiorGaps,1);
  assert.equal(day.status,'CHECK_DATED_FILE_FIRST');
  assert.equal(run([file+'T0700']).sessions[markets[0]][1].status,'MINUTE_FILES_ONLY');
  for(const bad of [[file,file],[file+'T2400'],[file.replace('post','pre')],[file.replace('12-15','02-30')],['../'+file],[]])
    assert.throws(()=>run(bad));
}
const report=segmentReport(now);
assert.deepEqual(report,load('prague-segments'));
assert.deepEqual(report.segments.map(s=>s.forReview),[7,7,9]);
const row=JSON.parse(readFileSync('data/euronext-prague.json')).shares[0];
for(const patch of [{mic:'XETR'},{segment:'Free Market'},{symbol:'OTHER'},{currency:'EUR'}])
  assert.deepEqual(segmentStatus({...row,...patch}),['IDENTITY_REVIEW']);
assert.ok(preflight('XPRA','PSE_LIST','2026-12-15').missing.archive.length);
