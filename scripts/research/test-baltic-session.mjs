import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {activity,listings,session} from './baltic-session.mjs';

const date='2026-12-11', isin='EE3100034653';
const link='<a class="compname" href="/statistics/en/instrument/'+isin+'/trading?date='+date+'">ARC1T</a>';
const tr='<tr>'+['Arco',link,'2','','','','','3','1,200','','','','','TLN'].map(x=>'<td>'+x+'</td>').join('')+'</tr>';
const [row]=listings(tr,date);
assert.equal(row.mic,'XTAL');
assert.throws(()=>listings(tr+tr,date));
assert.throws(()=>listings(tr,'2026-12-10'));
const page='(11.12.2026) Tallinn market | Regulated market shares ARC1T | ISIN '+isin+
  ' 2 EUR 0% High 3 Low 1 Open 2 Trades 3 Volume 1,200 Turnover 2400';
assert.equal(session(page,row,date),'LAST_AND_RANGE_CHECKED');
for (const bad of ['Riga','Vilnius'])
  assert.equal(session(page.replace('Tallinn',bad),row,date),'IDENTITY_OR_DATE_MISSING');
assert.equal(session(page,row,'2026-12-10'),'IDENTITY_OR_DATE_MISSING');
assert.equal(session(page,{...row,volume:0},date),'VOLUME_UNVERIFIED');
assert.equal(session(page,{...row,last:'3'},date),'PRICE_UNVERIFIED');
assert.equal(session(page.replace('High 3','High 1'),row,date),'PRICE_UNVERIFIED');
assert.equal(session(page.replace('3 Volume 1,200','0 Volume 0'),{...row,trades:0,volume:0},date),'ZERO_TRADES_REPORTED');
assert.equal(activity(page+' Core business: Retail investment fund<br>',row,date),'EXCLUDED');
assert.equal(activity(page+' Core business: Wholesale<br>',row,date),'OPERATING_INDICATION');
const proof=JSON.parse(await readFile('research/admission/2026-12-14/baltic-session.json'));
assert.equal(proof.publication,false);
assert.equal(proof.sources.length,135);
assert.equal(new Set(proof.sources.map(s=>s.url)).size,135);
for (const s of proof.sources) assert.match(s.sha256,/^[a-f0-9]{64}$/);
for (const [mic,total,zero,selected] of [['XTAL',29,5,15],['XRIS',13,2,6],['XLIT',25,3,10]]) {
  const rows=proof.results.filter(r=>r.mic===mic);
  assert.equal(rows.length,total);
  assert.equal(rows.filter(r=>r.trading==='ZERO_TRADES_REPORTED').length,zero);
  assert.equal(rows.filter(r=>r.candidate).length,selected);
  for (const r of rows) assert.equal(r.candidate,r.matched && r.issuer==='OPERATING_INDICATION' && r.trading==='LAST_AND_RANGE_CHECKED');
}
console.log('Baltic session checks passed');

const {fallback,check}=await import('../history/baltic-day-review.mjs');
const stat={...row,date,snapshotDate:date,lastTradeDate:date,status:'TRADED',
  bar:{date,open:2,close:2,high:3,low:1,volume:1200}};
assert.equal(fallback(row,stat,date),'STATS_RANGE_CHECKED');
for(const patch of [{date:'2026-12-10'},{mic:'XLIT'},{isin:'LT0000128092'},{volume:null},
  {bar:{...stat.bar,high:1}},{bar:{...stat.bar,volume:0}}])
  assert.notEqual(fallback(row,{...stat,...patch},date),'STATS_RANGE_CHECKED');
assert.equal(check(row,[],page,date),'IDENTITY_REVIEW');
assert.equal(check(row,[{...row,currency:'EUR'}],null,date),'MISSING_INSTRUMENT_PAGE');
const evidence=JSON.parse(await readFile('research/admission/2026-12-15/baltic-day.json'));
assert.deepEqual(evidence.markets.map(m=>m.checks.length),[25,10,23]);
assert.equal(evidence.archived+evidence.admitted,0);
assert.equal(evidence.publication,false);
