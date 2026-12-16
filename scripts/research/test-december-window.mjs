import assert from 'node:assert/strict';
import {remainingSessions} from './december-window.mjs';
import {europeWindow} from './europe-session-window.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
const days=(mic,time)=>remainingSessions(mic,new Date(time))?.sessions.map(s=>s.day);
assert.equal(days('XBSE','2026-12-16T05:30Z'),undefined);
assert.equal(days('XLON','2026-12-15T22:59Z'),undefined);
assert.deepEqual(days('XLUX','2026-12-15T22:00Z'),['2026-12-14','2026-12-15']);
assert.deepEqual(days('XLON','2026-12-28T23:00Z'),['2026-12-23','2026-12-24']);
assert.deepEqual(days('XLUX','2026-12-28T23:00Z'),['2026-12-24','2026-12-28']);
const rows=await europeWindow(new Date('2026-12-16T06:00Z'));
for(const mic of ['XLUX','XLON']) {
  const r=rows.find(x=>x.mic===mic);
  assert.deepEqual(r.dates,['2026-12-14','2026-12-15']);
  assert.match(r.blocked,/YEAR_NOT_APPROVED/);
  assert.equal(r.partial.researchOnly,true);
  assert.throws(()=>sessionCalendar(mic,'2026-12-24'),/YEAR_NOT_APPROVED/);
  const window=remainingSessions(mic,new Date('2027-01-04T23:00Z'));
  assert.deepEqual(window.sessions,[{day:'2026-12-31',halfDay:true},{day:'2027-01-04',halfDay:false}]);
}
console.log(rows.filter(r=>r.dates).length,'session windows');
