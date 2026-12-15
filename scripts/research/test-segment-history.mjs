import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reconcile} from './segment-reference.mjs';

const read=async f=>JSON.parse(await readFile('research/admission/'+f));
const previous=(await read('2026-12-14/newconnect-start.json')).XNCO.checked;
const segments=await read('2026-12-15/segments.json');
assert.equal(segments.worklist.length,11);
assert.equal(segments.admitted+segments.archived,0);
assert.equal(segments.publication,false);
const seen=new Set();
for(const {review,repairs} of segments.worklist) {
  for(const row of review) {
    assert(!seen.has(row.isin) && !row.flags.length);
    seen.add(row.isin);
  }
  assert(repairs.every(r=>r.flags.length>0));
}
assert.equal(seen.size,8);
const entry={primary:'WBDP',symbol:'WAH',currency:'EUR'};
const key='AT0000A25NJ6';
const test=rows=>reconcile(new Map([[key,rows]]),new Set())[0];
assert.equal(test([entry]).review.length,1);
assert(test([entry,entry]).repairs.every(r=>r.flags.includes('AMBIGUOUS')));
assert.equal(test([{...entry,currency:'USD'}]).review.length,0);
assert.equal(test([{...entry,primary:'XWBO'}]).review.length,0);

for (const year of [2022,2023,2024,2025]) {
  const data=await read('2026-12-15/xnco-'+year+'.json');
  assert.equal(data.admitted+data.archived+data.confirmedNoTrade,0);
  const dates=new Set(data.missingWeekdays);
  for(const [date,hash] of data.sessions) {
    assert(!dates.has(date) && date.startsWith(year+'-'));
    assert.match(hash,/^[a-f0-9]{64}$/);
    dates.add(date);
  }
  for(let d=new Date(year+'-01-01');d.getUTCFullYear()===year;d.setUTCDate(d.getUTCDate()+1))
    if(d.getUTCDay()%6) assert(dates.has(d.toISOString().slice(0,10)));
  const seenRows=new Set();
  for(const [status,group] of Object.entries(data.byStatusAndIsin)) {
    let n=0;
    for(const [id,indices] of Object.entries(group)) for(const i of indices) {
      assert(Number.isInteger(i) && data.sessions[i]);
      const key=id+'|'+i;
      assert(!seenRows.has(key));
      seenRows.add(key);
      n++;
    }
    assert.equal(n,data.counts[status]);
  }
  const ids=Object.keys(data.byStatusAndIsin.CHECKED);
  assert.deepEqual(ids.filter(id=>Object.hasOwn(previous,id)).sort(),data.alsoChecked2026);
  assert(data.counts.CHECKED>0);
}
