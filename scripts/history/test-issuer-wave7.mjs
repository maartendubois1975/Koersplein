import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyGermanIssuerBusinesses} from './german-issuer-business.mjs';
const dir='research/admission/frankfurt/';
const read=async n=>JSON.parse(await fs.readFile(dir+n));
const catalog=await read('candidate-companies.json');
const report=await read('issuer-business-wave7-2026-12-07.json');
const expected=['DE0006201403','DE000A0HN5C6','DE000DWS1007','DE000A41YCM0','DE000A40ZVU2','DE000A41YGH1','DE000A0LR4P1','DE000A2AAA75'];
assert.deepEqual(report.results.map(p=>p.isin),expected);
assert.deepEqual(applyGermanIssuerBusinesses(catalog,report),catalog);
assert.equal(catalog.shares.length,336);
assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='VERIFIED_OPERATING').length,325);
assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='REVIEW_PENDING').length,11);
assert.equal(catalog.shares.filter(s=>s.primaryListingStatus==='VERIFIED_PRIMARY').length,3);
assert.equal(catalog.shares.filter(s=>s.currentListingStatus==='VERIFIED_ACTIVE').length,0);
assert.equal(catalog.publicationApproved,false);
assert.equal(report.results.filter(p=>p.authorityFormat==='PDF_TEXT').length,3);
const digest=p=>createHash('sha256').update(JSON.stringify(p)).digest('hex');
for(const [i,edits] of [[0,{issuerId:'LEI:BAD'}],[0,{authorityTextSha256:'0'.repeat(64)}],[1,{sourceTextSha256:'0'.repeat(64)}],[3,{sourceUrl:'https://example.com/fake'}],[3,{primaryListingVerified:true}]]){
 const bad=structuredClone(report);const {metadataSha256,...fields}=bad.results[i];Object.assign(fields,edits);
 bad.results[i]={...fields,metadataSha256:digest(fields)};
 assert.throws(()=>applyGermanIssuerBusinesses(catalog,bad),/GERMAN_BUSINESS_REVIEW_PROOF/);
}
assert.throws(()=>applyGermanIssuerBusinesses(catalog,{...report,publicationApproved:true}),/GERMAN_BUSINESS_REPORT/);
console.log('Eight German issuers independently of listing and prices; 325 activities, 11 not verified operating, authority/PDF tampering and publication promotion rejected PASS');
