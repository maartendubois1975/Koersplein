import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applyGermanIssuerBusinesses,projectGermanIssuerBusiness,collectGermanIssuerBusinessSources} from './german-issuer-business.mjs';
const read = async p => JSON.parse(await fs.readFile(p));
const hash = v => createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex');
const dir = 'research/admission/frankfurt/';
const catalog = await read(dir+'candidate-companies.json'), report = await read(dir+'issuer-business-wave3-2026-12-06.json');
assert.equal(report.results.length,13);
assert.deepEqual(applyGermanIssuerBusinesses(catalog,report),catalog);
assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='VERIFIED_OPERATING').length,325);
assert.equal(catalog.shares.filter(s=>s.primaryListingStatus==='VERIFIED_PRIMARY').length,3);
assert(catalog.shares.every(s=>s.currentListingStatus!=='VERIFIED_ACTIVE'));
for(const p of report.results){assert.equal(p.primaryListingVerified,false);assert(p.excerpt.split(/\s+/).length<=25);}
const pdfs=report.results.filter(p=>p.authorityFormat==='PDF_TEXT');assert.equal(pdfs.length,2);
for(const p of pdfs){
 const share=catalog.shares.find(s=>s.isin===p.isin);
 assert.throws(()=>projectGermanIssuerBusiness({url:p.sourceUrl,raw:p.excerpt,sha256:hash(p.excerpt),retrievedAt:p.retrievedAt},{url:p.authorityUrl,format:'PDF_TEXT',bytes:Buffer.from('%PDF fake'),text:p.issuerNameExcerpt+' '+p.isin,sha256:p.authoritySha256,retrievedAt:p.authorityRetrievedAt},share,{excerpt:p.excerpt,activity:p.activity,issuerNameExcerpt:p.issuerNameExcerpt}),/SOURCE/);
 for(const changes of [{authorityTextSha256:'0'.repeat(64)},{authoritySha256:'0'.repeat(64)},{authorityDocumentDate:'2027-01-01'},{authorityFormat:'HTML'}]){
  const bad=structuredClone(report),target=bad.results.find(r=>r.isin===p.isin);Object.assign(target,changes);const{metadataSha256,...fields}=target;target.metadataSha256=hash(fields);assert.throws(()=>applyGermanIssuerBusinesses(catalog,bad),/PROOF/);
 }
 const pending=structuredClone(catalog);pending.shares.find(s=>s.isin===p.isin).operatingCompanyStatus='REVIEW_PENDING';let calls=0;
 const collection=await collectGermanIssuerBusinessSources(pending,[{isin:p.isin,sourceUrl:p.sourceUrl}],{fetchImpl:async()=>{calls++;throw Error('must not fetch an unextracted PDF');}});
 assert.equal(calls,0);assert.equal(collection.report.results[0].reason,'PDF_AUTHORITY_REQUIRES_REVIEWED_EXTRACTION');
}
const mutares=report.results.find(p=>p.isin==='DE000A2NB650');
const make=(url,raw)=>({url,raw,sha256:hash(raw),retrievedAt:mutares.retrievedAt});
const ms=catalog.shares.find(s=>s.isin===mutares.isin),auth=make(mutares.authorityUrl,mutares.issuerNameExcerpt+' '+mutares.isin);
assert.equal(projectGermanIssuerBusiness(make(mutares.sourceUrl,mutares.excerpt),auth,ms,mutares).isin,ms.isin);
assert.throws(()=>projectGermanIssuerBusiness(make('https://mutares.com.evil.example/company',mutares.excerpt),auth,ms,mutares),/SOURCE/);
const classes=await read(dir+'sartorius-equity-class-review-2026-12-06.json'),p=classes.results[0],{metadataSha256,...fields}=p;assert.equal(hash(fields),metadataSha256);
assert.equal(p.ordinaryIsin,'DE0007165607');assert.equal(p.preferredIsin,'DE0007165631');assert.equal(p.ordinarySymbol,'SRT');assert.equal(p.preferredSymbol,'SRT3');assert.equal(p.priceHistoryJoinApproved,false);assert(p.excerpts.join(' ').split(/\s+/).length<=25);
assert(catalog.shares.some(s=>s.isin===p.ordinaryIsin));assert(!catalog.shares.some(s=>s.isin===p.preferredIsin));
const access=await read(dir+'issuer-wave3-source-access-2026-12-06.json');assert.equal(access.results.length,67);assert(access.results.some(r=>r.status==='EMPTY_VISIBLE_BODY_NOT_EVIDENCE'));assert(!JSON.stringify(access).includes('"raw":'));
for(const isin of ['DE0005909006','DE0007257503','DE000DWS1007','DE000UNSE026','DE000ENAG999','DE000A2N4H07','DE000A2DA588','DE000A40ZTT8'])assert.equal(catalog.shares.find(s=>s.isin===isin).operatingCompanyStatus,[...(await read(dir+'issuer-business-wave6-2026-12-06.json')).results,...(await read(dir+'issuer-business-wave7-2026-12-07.json')).results].some(p=>p.isin===isin)?'VERIFIED_OPERATING':'REVIEW_PENDING');
console.log('13 issuer activities, exact original PDF security references, IR subdomain binding, Sartorius ordinary/preference separation and isolated empty/redirect/error sources PASS');
