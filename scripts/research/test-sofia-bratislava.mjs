import {sessionCalendar} from '../history/trading-calendar.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {segment,sessions,monthly} from './sofia-bratislava.mjs';

const proof = JSON.parse(readFileSync('research/admission/2026-12-14/sofia-bratislava.json'));
const {ABUL,GBUL,XBRA} = proof.markets;
assert.equal(proof.mode,'RESEARCH_ONLY');
assert.deepEqual([proof.admitted,proof.archived,proof.confirmedNoTrade],[0,0,0]);
assert.equal(proof.sources.filter(s=>s.file.endsWith('.pdf')).length,11);
assert.equal(new Set([...ABUL,...GBUL].map(r=>r.isin)).size,54);
for (const [rows,size,total] of [[ABUL,41,721],[GBUL,13,760]]) {
  assert.equal(rows.length,size);
  assert.equal(rows.flatMap(r=>r.checked).length,total);
  for (const r of rows) assert.equal(new Set(r.checked).size,r.checked.length);
}
assert.equal(XBRA.length,19);
assert(XBRA.every(row=>row.status==='LAST_PRICE_ONLY' && !('volume' in row)));
const share={symbol:'RSW',isin:'BG1100039103',mic:'XBUL',currency:'EUR'};
const data=[['BSE Code','RSW'],['ISIN Code',share.isin],['Security Type','shares'],
  ['Trading currency','EUR'],['Market segment','beam Equities']];
const profile={'1':{result:{data}}};
assert.equal(segment(profile,share),'GBUL');
assert.throws(()=>segment(profile,{...share,symbol:'OTHER'}));
data.push(['Market','BSE Main Market']);
assert.equal(segment(profile,share),null);
data.push(['Market','BaSE Alternative Market']);
assert.throws(()=>segment(profile,share));
const bars={s:'ok',t:[Date.UTC(2026,0,5)/1000],o:[2],h:[3],l:[1],c:[2],v:[0]};
assert.equal(sessions(bars,'01.01.2026')['2026-01-05'],'VOLUME_UNVERIFIED');
assert.equal(sessions(bars,'06.01.2026')['2026-01-05'],'CALENDAR_REVIEW');
assert.throws(()=>sessions({...bars,t:[...bars.t,...bars.t]},'01.01.2026'));
const sample = `Monthly Trading Summary - January 2026
Shares and Units
ISIN Last Price
P Biotika CS0009013453 296 28 8 0 0 0 296 11,00 29.1.2026
AKCIE a PL SPOLU
V Bond SK1110001502 10,00 28.1.2026`;
assert.deepEqual(monthly(sample,'2026-01'),[{isin:'CS0009013453',status:'LAST_PRICE_ONLY',date:'2026-01-29'}]);
assert.throws(()=>monthly(sample,'2026-02'));
assert.equal(monthly(sample.replace('29.1','31.1'),'2026-01')[0].status,'DATE_OR_PRICE_REVIEW');
assert.equal(monthly(sample.replace('Biotika','Other'),'2026-01')[0].status,'ISSUER_REVIEW');
console.log('Sofia segments and Bratislava monthly observations PASS');
assert.equal(sessions({...bars,t:[Date.UTC(2026,2,3)/1000]},'01.01.2026')['2026-03-03'],'CALENDAR_REVIEW');
assert.equal(monthly(sample.replace('29.1','6.1'),'2026-01')[0].status,'DATE_OR_PRICE_REVIEW');
for (const row of [...ABUL,...GBUL])
  for (const date of row.checked) assert.ok(sessionCalendar('XBUL',date).open);
for (const row of XBRA) assert.ok(sessionCalendar('XBRA',row.date).open);
