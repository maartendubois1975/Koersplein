import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {verifyGleifIssuer} from './gleif-issuer-review.mjs';
const read=async p=>JSON.parse(await fs.readFile(p));const dir='research/admission/vienna/';
const report=await read(dir+'gleif-review-2026-12-05.json'),saved=await read(dir+'gleif-decisions-2026-12-05.json');
const responses=JSON.parse(gunzipSync(await fs.readFile(saved.sourceFile))).responses,options={asOf:report.reviewedAt};
const decisions=report.results.map(e=>verifyGleifIssuer(e,responses,options));assert.deepEqual(decisions,saved.results);
assert.equal(decisions.length,54);assert(decisions.every(d=>d.status==='VERIFIED_ISSUER_IDENTITY'&&!d.currentPrimaryListingVerified&&!d.operatingCompanyVerified));assert.equal(new Set(decisions.map(d=>d.issuerId)).size,54);
const catalog=await read(dir+'candidate-companies.json');for(const s of catalog.shares){const d=decisions.find(d=>d.isin===s.isin);assert.equal(s.issuerId,d.issuerId);assert.equal(s.issuerEvidence,d.sourceUrl);assert(['REVIEW_PENDING','VERIFIED_OPERATING'].includes(s.operatingCompanyStatus));}
const bank=decisions.find(d=>!d.inverseConfirmed);assert(bank,'Incomplete inverse first pages do not invalidate documented exact root mappings');
const entry=report.results[0];assert.throws(()=>verifyGleifIssuer({...entry,isin:'AT0000000000'},responses,options),/REQUEST_MISMATCH/);
assert.throws(()=>verifyGleifIssuer(entry,responses,{asOf:'2026-12-04T00:00:00Z'}),/FUTURE_OR_INVALID_COPY/);
const corrupt=structuredClone(responses);corrupt.find(r=>r.url===entry.sourceUrl).raw+=' ';assert.throws(()=>verifyGleifIssuer(entry,corrupt,options),/SOURCE_CHANGED/);
function changedResponse(change){const list=structuredClone(responses),source=list.find(r=>r.url===entry.sourceUrl),doc=JSON.parse(source.raw);change(doc);source.raw=JSON.stringify(doc);source.sha256=createHash('sha256').update(source.raw).digest('hex');return [list,{...entry,sourceSha256:source.sha256}];}
let [list,altered]=changedResponse(doc=>doc.meta.pagination.total++);assert.throws(()=>verifyGleifIssuer(altered,list,options),/INCOMPLETE_PAGE/);
[list,altered]=changedResponse(doc=>doc.data[0].attributes.entity.category='FUND');assert.equal(verifyGleifIssuer(altered,list,options).status,'ENTITY_CATEGORY_REVIEW_REQUIRED');
[list,altered]=changedResponse(doc=>doc.data[0].attributes.entity.status='INACTIVE');assert.equal(verifyGleifIssuer(altered,list,options).status,'ENTITY_NOT_ACTIVE');
[list,altered]=changedResponse(doc=>doc.links.first=doc.links.first.replace(entry.isin,'AT0000000000'));assert.throws(()=>verifyGleifIssuer(altered,list,options),/RESPONSE_SCOPE/);
console.log('Vienna: 54 certified ISIN/LEI identities, raw source replay, checksum, scoped pagination, current entity and separate business/primary admission PASS');
