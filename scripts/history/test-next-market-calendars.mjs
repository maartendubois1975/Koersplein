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
