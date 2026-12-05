import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
import {applyIssuerDocumentReviews} from './issuer-document-review.mjs';
import {projectCompanyProfile,applyCompanyProfileReview} from './company-profile-review.mjs';
import {applyCandidateMembershipReview,membershipEvidenceHash} from './candidate-membership-review.mjs';
import {parseViennaListingHeader} from './vienna-company-review.mjs';
const read=async p=>JSON.parse(await fs.readFile(p));const hash=s=>createHash('sha256').update(s).digest('hex');
for(const [mic,place,operating,pending] of [['XWBO','vienna',44,9],['XMAD','madrid',108,1]]){
 const dir='research/admission/'+place+'/',catalog=await read(dir+'candidate-companies.json'),report=await read(dir+'business-review-2026-12-05.json');
 const reviewed=applyCompanyProfileReview(catalog,report);assert.deepEqual(mic==='XWBO'?applyIssuerDocumentReviews(reviewed,await read(dir+'issuer-document-review-2026-12-05.json')):reviewed,catalog);assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='VERIFIED_OPERATING').length,operating);assert.equal(catalog.shares.filter(s=>s.operatingCompanyStatus==='REVIEW_PENDING').length,pending);
 assert(report.results.every(r=>r.profile.profileExcerpt.split(/\s+/).filter(Boolean).length<=25));assert(!/"(?:lastClosePrice|marketCap|lastPrice|volume|openingPrice)"\s*:/.test(JSON.stringify(report)));
 assert.equal(catalog.publicationApproved,false);assert(catalog.shares.every(s=>s.primaryListingStatus==='RESEARCH_CANDIDATE'||mic==='XWBO'&&s.symbol==='FLU'&&s.primaryListingStatus==='VERIFIED_PRIMARY'));
 assert.throws(()=>applyCompanyProfileReview(catalog,{...report,results:report.results.slice(1)}),/COMPLETENESS/);
 assert.throws(()=>applyCompanyProfileReview(catalog,report,{asOf:'2026-12-04'}),/SCOPE_OR_COMPLETENESS/);
 let bad=structuredClone(report);bad.results[0].profile.profileExcerpt='Changed activity evidence';assert.throws(()=>applyCompanyProfileReview(catalog,bad),/PROOF_CHANGED/);
 bad=structuredClone(report);bad.results[0].profile.issuerId='LEI:WRONG';assert.throws(()=>applyCompanyProfileReview(catalog,bad),/IDENTITY/);
 bad=structuredClone(report);const entry=bad.results.find(r=>r.decision==='SOURCE_PROFILE_MISSING');entry.decision='OPERATING_BUSINESS';entry.activity='Unproved';assert.throws(()=>applyCompanyProfileReview(catalog,bad),/EVIDENCE_INCOMPLETE/);
 // The parser fixture retains only the original bounded excerpt, never a quote page.
 const sample=report.results.find(r=>r.decision==='OPERATING_BUSINESS'),share=catalog.shares.find(s=>s.isin===sample.isin),p=sample.profile;
 const raw=mic==='XMAD'?JSON.stringify({profile:p.profileExcerpt}):'<meta property="og:url" content="'+p.sourceUrl+'"><span class="header-summary"><span>ISIN: '+p.isin+' · Symbol: '+p.symbol+'</span></div><div class="company-description">'+p.profileExcerpt+'</div>';
 const source={url:p.sourceUrl,retrievedAt:p.retrievedAt,raw,sha256:hash(raw)};
 assert.equal(projectCompanyProfile(source,share,mic).profileExcerpt,p.profileExcerpt);
 assert.throws(()=>projectCompanyProfile({...source,raw:source.raw+' '},share,mic),/SOURCE_CHANGED/);
 assert.throws(()=>projectCompanyProfile({...source,url:source.url.replace('https://','https://unrelated.example/')},share,mic),/SOURCE_SCOPE/);
 if(mic==='XMAD')assert.throws(()=>projectCompanyProfile({...source,url:source.url.replace(share.sourceCompanyKey,'WRONG')},share,mic),/SOURCE_SCOPE/);
}
const dir='research/admission/vienna/',review=await read(dir+'membership-review-2026-12-05.json'),catalog=await read(dir+'candidate-companies.json');
const reconstructed={...catalog,shares:[...catalog.shares,review.exclusions[0].candidate]};
assert.equal(applyCandidateMembershipReview(reconstructed,review).shares.length,53);assert(!catalog.shares.some(s=>s.isin==='AT0000A325L0'));assert.equal(review.exclusions[0].effectiveDelistingDate,null);assert.equal(review.exclusions[0].currentlyListed,true);
let bad=structuredClone(review);bad.exclusions[0].effectiveDelistingDate='2026-12-01';assert.throws(()=>applyCandidateMembershipReview(reconstructed,bad),/IDENTITY_OR_EFFECT/);
bad=structuredClone(review);bad.exclusions[0].evidence[0].excerpt='Changed designation';assert.throws(()=>applyCandidateMembershipReview(reconstructed,bad),/EVIDENCE_CHANGED/);
assert.throws(()=>applyCandidateMembershipReview(reconstructed,review,{asOf:'2026-12-04'}),/SCOPE/);
const reports=await read(dir+'business-review-2026-12-05.json');assert(reports.results.some(r=>r.decision==='OPERATING_BUSINESS'&&r.profile.sourceUrl.includes('/aktien-')));
const g=reports.results.find(r=>r.profile.sourceUrl.includes('/aktien-'));const header='<meta property="og:url" content="'+g.profile.sourceUrl+'"><span class="header-summary"><span>ISIN: '+g.isin+' · Kürzel: '+g.symbol+'</span></div>';
assert.equal(parseViennaListingHeader(header,g.isin,{allowGerman:true}).symbol,g.symbol);assert.throws(()=>parseViennaListingHeader(header,g.isin),/IDENTITY_MISMATCH/);
console.log('152 business activities confirmed; 10 unresolved, English/German identifier binding, bounded metadata proof, missing/future/changed evidence rejection and ACAG transaction exclusion PASS');
