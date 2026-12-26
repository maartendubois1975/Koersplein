import assert from 'node:assert/strict';
import {historyCoverage} from './board-history.mjs';
const id={market:'XAMS',mic:'XAMS',symbol:'A',isin:'NL0000000001',unit:'EUR'};
const line=(day,status,extra={})=>({...id,date:'2026-12-'+day,status,...extra});
const sample=[line(18,'VERIFIED'),line(17,'MISSING_FILE'),line(16,'NO_TRADES'),
  line(15,'VERIFIED'),line(15,'VERIFIED',{book:'other'}),line(15,'ZERO_VOLUME_REVIEW',{symbol:'B'}),
  line(14,'VOLUME_UNVERIFIED'),line(11,'NOT_LISTED')];
const [r]=historyCoverage(['XAMS'],sample);
assert.deepEqual(r,{market:'XAMS',first:'2026-12-15',last:'2026-12-18',pairs:3,lines:2,noTrades:1,
  unresolved:3,missingDays:['2026-12-17'],partialDays:['2026-12-15'],unresolvedDays:['2026-12-14'],
  noTradeDays:['2026-12-16'],calendarBlocked:false});
assert.throws(()=>historyCoverage(['XAMS'],[...sample,sample[0]]),/DUPLICATE_PAIR/);
assert.throws(()=>historyCoverage(['XAMS'],[line(18,'VERIFIED',{unit:null})]),/INCOMPLETE_PAIR/);
assert.equal(historyCoverage(['XBSE'],[{market:'XBSE',date:null,status:'CALENDAR_BLOCKED'}])[0].calendarBlocked,true);
