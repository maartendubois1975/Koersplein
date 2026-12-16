import assert from 'node:assert/strict';
import {sessionCalendar,latestClosedSession} from './trading-calendar.mjs';import {candidateCollectionMarkets,europeAdmissionReport} from './europe-admission.mjs';
for(const mic of ['XETR','XWBO','XMAD']){
 for(const year of ['2026','2027'])assert.equal(sessionCalendar(mic,year+'-01-01').open,false);
 assert.equal(sessionCalendar(mic,'2026-12-05').open,false);
 assert.equal(sessionCalendar(mic,'2026-12-04').open,true);
 assert.equal(sessionCalendar(mic,'2027-03-26').open,false);assert.equal(sessionCalendar(mic,'2027-03-29').open,false);
 assert.equal(latestClosedSession(mic,new Date('2026-12-05T12:00:00Z')),'2026-12-04');
}
assert.equal(sessionCalendar('XWBO','2026-10-26').open,false);assert.equal(sessionCalendar('XWBO','2027-10-26').open,false);
assert.equal(sessionCalendar('XWBO','2026-12-08').open,true);assert.equal(sessionCalendar('XETR','2026-05-14').open,true);
assert.equal(sessionCalendar('XETR','2026-12-24').open,false);assert.equal(sessionCalendar('XMAD','2026-12-24').open,true);assert.equal(sessionCalendar('XMAD','2026-12-24').halfDay,true);
assert.equal(sessionCalendar('XWBO','2026-12-30').halfDay,true);assert.equal(sessionCalendar('XETR','2026-12-30').halfDay,true);
assert.equal(sessionCalendar('XMAD','2027-12-31').halfDay,true);assert.equal(sessionCalendar('XETR','2027-12-31').open,false);
assert.equal(latestClosedSession('XETR',new Date('2026-12-04T20:00:00Z')),'2026-12-03','Research cutoff includes extended retail; no early completion');
assert.deepEqual(Object.keys(candidateCollectionMarkets()).sort(),['XMIL','XOSL']);
const report=await europeAdmissionReport();for(const mic of ['XETR','XWBO','XMAD']){const row=report.find(r=>r.mic===mic);assert.deepEqual(row.calendarYears,['2026','2027']);assert.equal(row.automaticCollection,false);assert.equal(row.publicRights,false);}
assert.throws(()=>sessionCalendar('XMAD','2028-01-03'),/YEAR_NOT_APPROVED/);
console.log('Xetra/Vienna/Madrid: 2026/27 official holidays, traded public holidays, half sessions, timezone cutoff and unchanged collector matrix PASS');

for(const mic of ['XSTO','XCSE','XHEL','XICE','XTAL','XRIS','XLIT']){
 const row=report.find(r=>r.mic===mic);
 assert.equal(row.automaticCollection,false);
 assert.equal(row.publicRights,false);
 assert.equal(sessionCalendar(mic,'2026-12-25').open,false);
 assert.equal(sessionCalendar(mic,'2026-12-14').open,true);
 assert.equal(latestClosedSession(mic,new Date('2026-12-14T19:00:00Z')),'2026-12-11');
 assert.equal(latestClosedSession(mic,new Date('2026-12-14T23:15:00Z')),'2026-12-14');
 if(['XTAL','XRIS','XLIT'].includes(mic)){
  assert.equal(row.adapter,'baltic-session');
  assert.throws(()=>sessionCalendar(mic,'2027-01-04'),/YEAR_NOT_APPROVED/);
 }else assert.equal(sessionCalendar(mic,'2027-03-26').open,false);
}
assert(sessionCalendar('XSTO','2026-10-30').halfDay);
assert(!sessionCalendar('XTAL','2026-02-24').open);
assert(sessionCalendar('XRIS','2026-02-24').open);
assert(!sessionCalendar('XRIS','2026-01-02').open);
assert(!sessionCalendar('XLIT','2026-03-11').open);

for(const mic of ['XPRA','XLON']){
  const row=report.find(r=>r.mic===mic);
  assert.equal(row.automaticCollection,false);
  assert.equal(row.publicRights,false);
  assert.equal(sessionCalendar(mic,'2027-03-26').open,false);
  assert.equal(sessionCalendar(mic,'2027-12-24').halfDay,mic==='XLON');
  assert.equal(sessionCalendar(mic,'2027-12-24').open,mic==='XLON');
  assert.equal(sessionCalendar(mic,'2027-07-05').open,mic==='XLON');
  assert.throws(()=>sessionCalendar(mic,'2028-01-04'),/YEAR_NOT_APPROVED/);
}
assert.throws(()=>sessionCalendar('XLON','2026-12-14'),/YEAR_NOT_APPROVED/);
assert.equal(latestClosedSession('XPRA',new Date('2026-12-15T17:00Z')),'2026-12-14');
assert.equal(latestClosedSession('XLON',new Date('2027-12-28T23:15Z')),'2027-12-24');
assert.ok(report.find(r=>r.mic==='XLON').blockers.includes('REVIEW_YEAR_CALENDAR_REQUIRED'));
for (const mic of ['XSWX','XWAR']) {
  assert.equal(latestClosedSession(mic,new Date('2026-12-15T21:59Z')),'2026-12-14');
  assert.equal(latestClosedSession(mic,new Date('2026-12-15T22:01Z')),'2026-12-15');
  assert.equal(latestClosedSession(mic,new Date('2027-01-03T12:00Z')),'2026-12-30');
  assert.throws(()=>sessionCalendar(mic,'2028-01-04'),/YEAR_NOT_APPROVED/);
  for (const date of ['2026-05-14','2027-05-17']) assert.equal(sessionCalendar(mic,date).open,mic==='XWAR');
  for (const date of ['2026-06-04','2027-05-03']) assert.equal(sessionCalendar(mic,date).open,mic==='XSWX');
}
for (const mic of ['XBUD','XBRA']) {
  const row = report.find(r=>r.mic===mic);
  assert.equal(row.automaticCollection,false);
  assert.equal(row.publicRights,false);
  assert.equal(latestClosedSession(mic,new Date('2026-12-15T21:59Z')),'2026-12-14');
  assert.equal(latestClosedSession(mic,new Date('2026-12-15T22:00Z')),'2026-12-15');
  assert.equal(sessionCalendar(mic,'2026-01-10').open,false);
  assert.equal(sessionCalendar(mic,'2026-01-06').open,mic==='XBUD');
  assert.equal(sessionCalendar(mic,'2026-05-08').open,true);
  assert.equal(latestClosedSession(mic,new Date('2026-08-24T18:00Z')),mic==='XBUD'?'2026-08-19':'2026-08-21');
}
assert.throws(()=>sessionCalendar('XBUD','2027-01-04'),/YEAR_NOT_APPROVED/);
assert.equal(latestClosedSession('XBRA',new Date('2027-09-16T12:00Z')),'2027-09-14');
for (const mic of ['XCYS','XLUX']) {
  const row = report.find(r=>r.mic===mic);
  assert.equal(row.automaticCollection,false);
  assert.equal(row.publicRights,false);
  assert.equal(sessionCalendar(mic,'2027-03-26').open,false);
  assert.equal(sessionCalendar(mic,'2027-12-24').open,mic==='XLUX');
  assert.equal(sessionCalendar(mic,'2027-12-31').halfDay,mic==='XLUX');
}
assert.equal(latestClosedSession('XCYS',new Date('2026-04-15T19:59Z')),'2026-04-09');
assert.equal(latestClosedSession('XCYS',new Date('2026-04-15T20:00Z')),'2026-04-15');
assert.equal(latestClosedSession('XCYS',new Date('2027-05-05T19:59Z')),'2027-04-29');
assert.throws(()=>sessionCalendar('XLUX','2026-12-15'),/YEAR_NOT_APPROVED/);
for (const day of ['05-06','05-17','06-23','11-01']) assert.equal(sessionCalendar('XLUX','2027-'+day).open,true);
assert.equal(report.find(r=>r.mic==='XMAL').automaticCollection,false);
assert.equal(sessionCalendar('XMAL','2026-05-04').open,true);
assert.equal(sessionCalendar('XMAL','2026-06-29').open,false);
assert.equal(latestClosedSession('XMAL',new Date('2026-12-28T12:00Z')),'2026-12-23');
assert.equal(latestClosedSession('XMAL',new Date('2026-12-31T22:30Z')),'2026-12-30');
assert.throws(()=>sessionCalendar('XMAL','2027-01-04'),/YEAR_NOT_APPROVED/);
const sofia = report.find(r=>r.mic==='XBUL');
assert.equal(sofia.automaticCollection,false);
assert.ok(sofia.blockers.includes('OFFICIAL_CLOSE_REVIEW_REQUIRED'));
for (const date of ['01-02','05-25','09-07','12-28','12-31'])
  assert.equal(sessionCalendar('XBUL','2026-'+date).open,false);
assert.equal(sessionCalendar('XBUL','2026-04-03').open,true);
assert.equal(latestClosedSession('XBUL',new Date('2026-04-14T19:59Z')),'2026-04-09');
assert.equal(latestClosedSession('XBUL',new Date('2026-12-29T20:59Z')),'2026-12-23');
assert.throws(()=>sessionCalendar('XBUL','2027-01-04'),/YEAR_NOT_APPROVED/);
