import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {summarize} from './central-day.mjs';
import {candidateCollectionMarkets,europeAdmissionPlan,europeAdmissionReport} from '../history/europe-admission.mjs';
const now = new Date('2026-12-16T03:00Z');
const load = file=>JSON.parse(readFileSync(file));
const admission = await europeAdmissionReport();
for (const [mic,day,checked] of [['XWAR','2026-12-14',339],['XWAR','2026-12-15',337],['XSWX','2026-11-30',140]]) {
  const proof = load('research/admission/2026-12-16/'+mic+'-'+day+'.json');
  const {currency,exceptions,screened} = proof;
  const isin = exceptions[0].isin;
  const row = [day,isin,currency,'CHECKED'];
  const run = (...rows)=>summarize(mic,day,rows,now);
  const replay = run(row);
  for(const key of ['mic','day','currency','url','selectionSha256','inventorySha256','storedPairs','admitted','modelInput','publicationApproved'])
    assert.equal(replay[key],proof[key]);
  assert.equal(proof.counts.CHECKED,checked);
  assert.equal(exceptions.length+checked,screened);
  assert.equal(new Set(exceptions.map(e=>e.isin)).size,exceptions.length);
  assert.equal(replay.counts.CHECKED,1);
  assert.equal(run(row,row).counts.DUPLICATE,1);
  assert.equal(run(row.with(2,'USD')).counts.CURRENCY_REVIEW,1);
  assert.equal(run(row.with(3,'ZERO_REPORTED')).counts.ZERO_REPORTED,1);
  assert.equal(run(row.with(3,'VOLUME_UNVERIFIED')).counts.VOLUME_UNVERIFIED,1);
  assert.throws(()=>run(),/SESSION_ABSENT/);
  assert.throws(()=>run(row.with(0,'2026-12-16')),/SOURCE_SCOPE/);
  assert.throws(()=>summarize(mic,day,[row],new Date(day+'T08:00Z')),/NOT_CLOSED/);
  const plan=structuredClone(europeAdmissionPlan);
  plan.markets.find(m=>m.mic===mic).daySource+='?changed';
  assert.throws(()=>candidateCollectionMarkets(plan),/CENTRAL_SOURCE_MISMATCH/);
  assert.equal(admission.find(m=>m.mic===mic).automaticCollection,false);
  if (mic==='XSWX') assert.equal(proof.sha256,load('research/admission/2026-12-14/central-europe.json').sources.find(s=>s.url===proof.url).sha256);
}
