import assert from 'node:assert/strict';
import {evidenceTiming,selectionSessions,marketWindow} from './selection-sessions.mjs';
import {issuerPages} from './issuer-activities.mjs';
import {primaryLines} from './primary-lines.mjs';
import {digest} from './verify-session-history.mjs';

const now=new Date('2026-12-19T15:00:00Z');
const proof=issuerPages().find(p=>p.symbol==='FTC');
const rows=[{...proof,after:[proof.lei],registry:'REGISTRY_MATCH',segment:'AIM',proof,
  next:'CHECK_DAILY_SOURCE'}];
const lines=[{...rows[0],status:'DATED_MATCH',annualMatches:1,otherIsins:[],task:rows[0].next}];
const report={scope:'RESEARCH_ONLY',publicationApproved:false,storedPairs:0,
  inputs:[digest(rows),digest(lines)],detailsSha256:digest(primaryLines(rows,lines))};
const run=patch=>selectionSessions(rows,lines,{...report,...patch},now);
const result=run({});
assert.equal(result.collectionAuthorized,false);
assert.equal(result.storedPairs,0);
assert.equal(result.markets.XLON.units.GBX.unitsPerCurrency,100);
assert.equal(result.markets.XLON.sourceCandidates,1);
assert.deepEqual(result.markets.XLON.sessions.map(x=>x.session),['2026-12-17','2026-12-18']);
assert.equal(result.markets.XLON.partial.researchOnly,true);
assert.equal(result.markets.XLON.calendar,'PARTIAL_RESEARCH_ONLY');
const early=marketWindow('XLON',new Date('2026-12-10T12:00Z'));
assert.deepEqual(early.sessions,[]);
assert.match(early.calendar,/YEAR_NOT_APPROVED 2026/);
assert.deepEqual(result.markets.XSWX.sessions.map(s=>s.session),['2026-12-17','2026-12-18']);
for(const s of result.markets.XSWX.sessions){
  const day=s.products.find(p=>p.product==='XSWX:day');
  assert.ok(day.missingForArchive.includes('businessRetention'));
  assert.ok(day.missingForCollection.includes('automatedAccess'));
}
assert.throws(()=>marketWindow('XXXX',now));
for(const patch of [{inputs:[]},{publicationApproved:true},{storedPairs:1},{scope:'PUBLIC'}])
  assert.throws(()=>run(patch),/SELECTION_INPUT/);
assert.throws(()=>run({detailsSha256:'changed'}),/SELECTION_REPLAY/);
assert.throws(()=>selectionSessions(rows,[],report,now),/SELECTION_INPUT/);
assert.deepEqual(result.markets.XLON.sessions[1].evidenceTiming,
  {earlier:0,sameDayUnconfirmed:0,later:1});
assert.deepEqual(evidenceTiming(['2026-12-16','2026-12-17','2026-12-18'],'2026-12-17'),
  {earlier:1,sameDayUnconfirmed:1,later:1});
const dated=issuerPages().find(p=>p.primary&&p.observed==='2026-12-18'&&p.kind==='ACTIVITY');
const sample=[{...dated,after:[dated.lei],registry:'REGISTRY_MATCH',segment:'AIM',proof:dated,next:'CHECK_DAILY_SOURCE'}];
const matched=[{...sample[0],status:'DATED_MATCH',annualMatches:1,otherIsins:[],task:sample[0].next}];
const replay=selectionSessions(sample,matched,{...report,inputs:[digest(sample),digest(matched)],
  detailsSha256:digest(primaryLines(sample,matched))},now);
assert.equal(replay.markets.XLON.sessions[1].evidenceTiming.sameDayUnconfirmed,1);
