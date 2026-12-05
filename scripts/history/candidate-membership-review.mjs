import {createHash} from 'node:crypto';
export const membershipEvidenceHash=proof=>createHash('sha256').update(JSON.stringify(proof)).digest('hex');
// A pending takeover is not an effective delisting event. This projection only
// removes an uncertain candidate; it never changes admitted history or forecasts.
export function applyCandidateMembershipReview(catalog,review,{asOf=review?.reviewedAt}={}){
 if(review?.schemaVersion!==1||review.scope!=='RESEARCH_MEMBERSHIP_EXCLUSIONS_ONLY'||review.mic!==catalog.mic||!Array.isArray(review.exclusions)||
  !Number.isFinite(Date.parse(asOf))||!Number.isFinite(Date.parse(review.reviewedAt))||Date.parse(review.reviewedAt)>Date.parse(asOf)||new Set(review.exclusions.map(e=>e.isin)).size!==review.exclusions.length)throw Error('MEMBERSHIP_REVIEW_SCOPE');
 const excluded=new Set();
 for(const row of review.exclusions){
  const share=catalog.shares.find(s=>s.isin===row.isin);
  if(!share||row.symbol!==share.symbol||row.issuerId!==share.issuerId||row.reason!=='DUAL_LISTING_AND_ANNOUNCED_DELISTING_REVIEW'||row.effectiveDelistingDate!==null||row.currentlyListed!==true||row.primaryListingResolved!==false)throw Error('MEMBERSHIP_EXCLUSION_IDENTITY_OR_EFFECT');
  if(!Array.isArray(row.evidence)||row.evidence.length<2)throw Error('MEMBERSHIP_EVIDENCE_INCOMPLETE');
  for(const proof of row.evidence){const {metadataSha256,...fields}=proof;
   if(metadataSha256!==membershipEvidenceHash(fields)||!/^https:\/\//.test(proof.url)||!/^[a-f0-9]{64}$/.test(proof.sourceSha256??'')||!Number.isFinite(Date.parse(proof.retrievedAt))||Date.parse(proof.retrievedAt)>Date.parse(asOf)||!Number.isFinite(Date.parse(proof.sourceDate))||Date.parse(proof.sourceDate)>Date.parse(asOf)||!proof.excerpt||proof.excerpt.split(/\s+/).length>25)throw Error('MEMBERSHIP_EVIDENCE_CHANGED');
  }
  excluded.add(row.isin);
 }
 return {...catalog,shares:catalog.shares.filter(s=>!excluded.has(s.isin))};
}
