import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {operationalMarketIssues,establishedMarkets} from './market-definitions.mjs';import {europeAdmissionReport} from './europe-admission.mjs';
const read=async p=>JSON.parse(await fs.readFile(p));const contracts=(await read('data/company-register-contracts.json')).catalogPreviews;
const report=await europeAdmissionReport();
for(const [mic,place,count] of [['XWBO','vienna',53],['XMAD','madrid',109]]){
 const catalog=await read('research/admission/'+place+'/candidate-companies.json');const issues=operationalMarketIssues(catalog,contracts[mic]);
 assert.equal(issues.filter(i=>i.startsWith('INVALID_ADMITTED_LISTING')).length,0);
 const primaryPending=catalog.shares.filter(s=>s.primaryListingStatus!=='VERIFIED_PRIMARY').length;assert.equal(issues.filter(i=>i.startsWith('UNVERIFIED_PRIMARY_LISTING')).length,primaryPending);const pending=catalog.shares.filter(s=>s.operatingCompanyStatus!=='VERIFIED_OPERATING').length;assert.equal(issues.filter(i=>i.startsWith('UNVERIFIED_OPERATING_COMPANY')).length,pending);
 const row=report.find(r=>r.mic===mic);assert.equal(row.reviewedIdentityIssues,0);assert.equal(row.reviewedPrimaryIssues,primaryPending);assert.equal(row.reviewedBusinessIssues,pending);assert(row.blockers.includes('COMPANY_REVIEW_REQUIRED'));assert.equal(row.automaticCollection,false);
 const changed=structuredClone(catalog);changed.shares[0].primaryListingStatus='VERIFIED_PRIMARY';changed.shares[0].operatingCompanyStatus='VERIFIED_OPERATING';delete changed.shares[0].operatingCompanyEvidence;
 assert(operationalMarketIssues(changed,contracts[mic]).includes('UNVERIFIED_PRIMARY_LISTING '+changed.shares[0].isin));
 changed.shares[0].primaryListingEvidence='https://exchange.example/primary-proof';changed.shares[0].operatingCompanyEvidence='https://issuer.example/business-proof';
 const after=operationalMarketIssues(changed,contracts[mic]);assert(!after.includes('UNVERIFIED_PRIMARY_LISTING '+changed.shares[0].isin));assert(!after.includes('UNVERIFIED_OPERATING_COMPANY '+changed.shares[0].isin));assert(after.some(i=>i.includes('SOURCE')||i.includes('RIGHTS')));
}
for(const mic of establishedMarkets)assert.deepEqual(operationalMarketIssues({mic,shares:[]},{}),[]);
console.log('Legal issuer identity never substitutes for explicit primary listing, operating activity or publication rights; five established markets preserved PASS');
