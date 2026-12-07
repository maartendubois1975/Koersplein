import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {applyGermanIssuerBusinesses} from './german-issuer-business.mjs';
const read=async n=>JSON.parse(await fs.readFile('research/admission/frankfurt/'+n));
const [catalog, report, screen]=await Promise.all(['candidate-companies.json','issuer-business-wave8-2026-12-07.json','final-issuer-screen-2026-12-07.json'].map(read));
assert.equal(screen.scope,'FINAL_GERMAN_CANDIDATE_OPERATING_SCREEN_RESEARCH_ONLY');
assert.equal(screen.publicationApproved,false);
assert.equal(screen.decisions.length,15);
assert.equal(new Set(screen.decisions.map(x=>x.isin)).size,15);
assert.equal(screen.decisions.filter(x=>x.decision.startsWith('NOT_SELECTED')).length,9);
assert.equal(screen.decisions.filter(x=>x.decision.endsWith('_PENDING')).length,2);
assert.deepEqual(screen.decisions.filter(x=>x.decision==='VERIFIED_OPERATING').map(x=>x.isin),report.results.map(x=>x.isin));
for(const r of screen.decisions){
  assert(new URL(r.source).protocol==='https:');
  assert(r.reason);
  const s=catalog.shares.find(s=>s.isin===r.isin);
  assert(s);
  assert.equal(s.operatingCompanyStatus,r.decision==='VERIFIED_OPERATING'?'VERIFIED_OPERATING':'REVIEW_PENDING');
  assert.notEqual(s.currentListingStatus,'VERIFIED_ACTIVE');
}
assert.deepEqual(applyGermanIssuerBusinesses(catalog,report),catalog);
assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='VERIFIED_OPERATING').length,325);
assert.equal(catalog.shares.filter(s=>s.primaryListingStatus==='VERIFIED_PRIMARY').length,3);
assert.equal(catalog.publicationApproved,false);
console.log('Final German 15-candidate screen: four verified activity proofs, nine not selected, two held, no price/listing promotion PASS');
