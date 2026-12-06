import {createHash} from 'node:crypto';
import {checkedIssuerPdf} from './issuer-pdf-source.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
// Reviewed intent is a monitoring event. It never establishes an effective
// exchange deletion, current trading, primary venue, or a price-history join.
export const delistingIntentSpec={"url":"https://www.ceconomy-mms.com/api/documents/file/adhoc_CECONOMY_301126_en.pdf","sha256":"1c3a1d88f095bfdc4c753fcfa6d58c813bf34c5d844c6911fc8f015774c50de4","textSha256":"aa273e93c693c956d5a809b218770a9525b73ebe62d99bdcd57cc570437a09b2","isin":"DE0007257503","issuerId":"LEI:5299001X9L42HXEBCZ51","announcedOn":"2026-11-30","excerpt":"CECONOMY intends to apply for the revocation of the admission of its shares"};
export function projectIssuerDelistingIntent(source,share){
 const spec=delistingIntentSpec;let text;
 try{text=checkedIssuerPdf(source,spec);}catch{throw Error('DELISTING_INTENT_SOURCE');}
 if(share.isin!==spec.isin||share.issuerId!==spec.issuerId||!text.includes(spec.isin)||!text.includes(spec.issuerId.slice(4))||!text.includes(spec.excerpt)||!text.includes('30 November 2026')||source.retrievedAt.slice(0,10)<spec.announcedOn)throw Error('DELISTING_INTENT_FACTS');
 const proof={scope:'DATED_ISSUER_DELISTING_INTENT_ONLY',mic:'XETR',isin:share.isin,issuerId:share.issuerId,symbol:share.symbol,sourceUrl:source.url,sourceSha256:source.sha256,sourceFormat:'PDF_TEXT',sourceTextSha256:spec.textSha256,retrievedAt:source.retrievedAt,announcedOn:spec.announcedOn,excerpt:spec.excerpt,eventState:'INTENT_ANNOUNCED',effectiveDelistingDate:null,inactiveDecision:false,currentTradingVerified:false,primaryListingVerified:false,priceHistoryJoinApproved:false};
 return {...proof,metadataSha256:hash(proof)};
}
export function applyIssuerDelistingIntents(catalog,report){
 if(catalog.mic!=='XETR'||report?.scope!=='REVIEWED_ISSUER_DELISTING_INTENTS'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('DELISTING_INTENT_REPORT');
 const shares=catalog.shares.map(s=>({...s})),spec=delistingIntentSpec;
 for(const p of report.results){const s=shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;
  if(!s||p.scope!=='DATED_ISSUER_DELISTING_INTENT_ONLY'||p.mic!==catalog.mic||p.isin!==spec.isin||p.issuerId!==spec.issuerId||p.issuerId!==s.issuerId||p.symbol!==s.symbol||p.sourceUrl!==spec.url||p.sourceSha256!==spec.sha256||p.sourceFormat!=='PDF_TEXT'||p.sourceTextSha256!==spec.textSha256||p.announcedOn!==spec.announcedOn||p.excerpt!==spec.excerpt||p.eventState!=='INTENT_ANNOUNCED'||p.effectiveDelistingDate!==null||p.inactiveDecision!==false||p.currentTradingVerified!==false||p.primaryListingVerified!==false||p.priceHistoryJoinApproved!==false||metadataSha256!==hash(fields)||!Number.isFinite(Date.parse(p.retrievedAt))||p.retrievedAt.slice(0,10)<spec.announcedOn||Date.parse(p.retrievedAt)>Date.parse(report.reviewedAt))throw Error('DELISTING_INTENT_REVIEW_CHANGED');
  s.listingReviewEvent='DELISTING_INTENT_ANNOUNCED';s.listingReviewEventAnnouncedOn=p.announcedOn;s.listingReviewEventEvidence=p.sourceUrl;s.listingReviewEventSha256=p.metadataSha256;
 }
 return {...catalog,shares};
}
