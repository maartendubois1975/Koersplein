import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { identify } from './placement-register.mjs';
import { proof,build } from './placement-sessions.mjs';
import { build as context } from './placement-context.mjs';

const raw=await readFile('research/admission/2026-12-13/placement-register.json');
assert.equal(createHash('sha256').update(raw).digest('hex'),'9fb44a2dc99109a8db4bfaf709b8a4d198fc5b454c4f54b0ae4c7d4669b14a9a');
const {records}=JSON.parse(raw);
assert.equal(records.filter(r=>r.placement==='Private placement').length,5);
const [tlm]=records;
const html="Symbol TLM ISIN code "+tlm.isin+" Code LEI "+tlm.lei+" Exchange / Market Euronext Growth Trading location Milan ICB 50202010 Electrical Components Website address site Operation IPO date Thu 18/12/2025 IPO type Private placement DOCUMENTATION <span class='file-date'>16/12/2025</span><span class='file'><a href=\"/sites/default/files/a.pdf\">";
assert.equal(identify(html,tlm).start,tlm.start);
assert.throws(()=>identify(html.replace('Milan','Oslo'),tlm),/IDENTITY/);
assert.throws(()=>identify(html.replace('16/12','19/12'),tlm),/DOCUMENT/);
assert.throws(()=>identify(html+html,tlm),/PAGE/);
const daily=JSON.parse(await readFile('research/admission/daily/2026-12-02/XMIL.json'));
const verify=()=>proof(daily,tlm,daily.session,daily.review.identityChecks);
assert.equal(verify().lastTradeDate,'2026-12-01');
daily.review.noTradeListings.find(x=>x.symbol==='TLM').lastTradeDate=daily.session;
assert.throws(verify,/QUOTE/);
daily.review.tradeConflicts.push(tlm);
assert.throws(verify,/CONFLICT/);
const sessions=await build();
assert.deepEqual(sessions,JSON.parse(await readFile('research/admission/2026-12-13/placement-sessions.json')));
assert.deepEqual(sessions.reports.map(r=>[r.symbol,r.confirmed.length,r.unconfirmed.length]),[['TLM',2,120],['ALMS',0,0],['OMG',7,26]]);
const report=await context();
assert.deepEqual(report,JSON.parse(await readFile('research/admission/2026-12-13/placement-context.json')));
assert.equal(report.comparisons.length,7);
for(const c of report.comparisons){
  assert.equal(c.observations.length,3);
  assert.ok(c.observations.every(o=>o.date>o.available_at.slice(0,10)));
}
console.log('Placement register PASS');
