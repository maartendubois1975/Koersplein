import {viennaIssuerReferenceFields} from './vienna-issuer-reference.mjs';
import {createHash} from 'node:crypto';import {cleanProfile} from './company-profile-review.mjs';import {parseViennaListingHeader} from './vienna-company-review.mjs';
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
// Explicit issuer facts supplement an exchange profile; they never infer a
// primary venue from ISIN country, headquarters, index membership or turnover.
export function projectIssuerDocument(source,authority,share,{mic,excerpts,primaryListing,activity,activityEvidenceExcerpt,authoritySupplement}={}){
 if(mic!=='XWBO'||hash(source.raw)!==source.sha256||hash(authority.raw)!==authority.sha256)throw Error('ISSUER_DOCUMENT_SOURCE_CHANGED');
 const header=parseViennaListingHeader(authority.raw,share.isin,{allowGerman:true});if(header.symbol!==share.symbol)throw Error('ISSUER_DOCUMENT_IDENTITY');
 const url=new URL(source.url),official=new URL(authority.url);if(official.origin!=='https://www.wienerborse.at'||!official.pathname.includes(share.isin)||url.protocol!=='https:')throw Error('ISSUER_DOCUMENT_AUTHORITY');
 let issuerHtml=authority.raw;
 if(authoritySupplement){
  if(authoritySupplement.url!==authority.url||authoritySupplement.method!=='POST'||authoritySupplement.form?.type!=='1'||authoritySupplement.form?.['ajax-call']!=='1'||authoritySupplement.form?.['params[c2097][action]']!=='index'||hash(authoritySupplement.raw)!==authoritySupplement.sha256)throw Error('ISSUER_DOCUMENT_AJAX_AUTHORITY');
  const content=JSON.parse(authoritySupplement.raw).c2097?.content;if(typeof content!=='string'||!cleanProfile(content).includes(share.name))throw Error('ISSUER_DOCUMENT_AJAX_IDENTITY');issuerHtml+=' '+content;
 }
 const {website}=viennaIssuerReferenceFields(issuerHtml);
 const domain=website?new URL(website).hostname.replace(/^www\./,''):null;
 const host=url.hostname.replace(/^www\./,'');
 let contactDomain=null;
 // The old Manner website is unreachable. The exchange's issuer-supplied IR
 // contact independently binds manner.com; no redirect or shared-name guess.
 if(!domain||!(host===domain||host.endsWith('.'+domain))){
  if(share.isin!=='AT0000728209'||!authoritySupplement||!/[A-Z0-9._%+-]+@manner\.com\b/i.test(issuerHtml)||!(host==='manner.com'||host.endsWith('.manner.com')))throw Error('ISSUER_DOCUMENT_UNBOUND_DOMAIN');
  contactDomain='manner.com';
 }
 const text=cleanProfile(source.raw);
 if(!Array.isArray(excerpts)||!excerpts.length||excerpts.some(e=>!e||!text.includes(e))||excerpts.join(' ').split(/\s+/).length>25)throw Error('ISSUER_DOCUMENT_FACTS');
 if(primaryListing&&primaryListing!=='XWBO')throw Error('ISSUER_DOCUMENT_PRIMARY_SCOPE');
 if(primaryListing&&!text.includes(share.isin))throw Error('ISSUER_DOCUMENT_PRIMARY_IDENTITY_REQUIRED');
 if(primaryListing&&!excerpts.some(e=>/^Prim\. listing: Vienna Stock Exchange$/.test(e)))throw Error('ISSUER_DOCUMENT_EXPLICIT_PRIMARY_REQUIRED');
 if(activity&&(!activityEvidenceExcerpt||!excerpts.includes(activityEvidenceExcerpt)))throw Error('ISSUER_DOCUMENT_ACTIVITY_REQUIRED');
 const proof={schemaVersion:1,scope:'EXPLICIT_CURRENT_ISSUER_FACTS',mic,isin:share.isin,symbol:share.symbol,issuerId:share.issuerId,sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,authorityUrl:authority.url,authoritySha256:authority.sha256,domainBinding:contactDomain?'EXCHANGE_IR_CONTACT_DOMAIN':authoritySupplement?'EXCHANGE_AJAX_LINK':'EXCHANGE_LINK',...(contactDomain?{issuerContactDomain:contactDomain}:{}),authoritySupplementSha256:authoritySupplement?.sha256??null,identityInIssuerDocument:text.includes(share.isin),activityEvidenceExcerpt:activityEvidenceExcerpt??null,excerpts,primaryListing:primaryListing??null,activity:activity??null};
 return {...proof,metadataSha256:hash(proof)};
}
export function applyIssuerDocumentReviews(catalog,report,{asOf=report?.reviewedAt}={}){
 if(report?.schemaVersion!==1||report.scope!=='REVIEWED_ISSUER_DOCUMENT_SUPPLEMENTS'||report.mic!==catalog.mic||!Array.isArray(report.results)||new Set(report.results.map(r=>r.isin)).size!==report.results.length||!Number.isFinite(Date.parse(asOf))||!Number.isFinite(Date.parse(report.reviewedAt))||Date.parse(report.reviewedAt)>Date.parse(asOf))throw Error('ISSUER_DOCUMENT_REVIEW_SCOPE');
 const shares=catalog.shares.map(s=>({...s}));
 for(const proof of report.results){const share=shares.find(s=>s.isin===proof.isin),{metadataSha256,...fields}=proof;
  if(!share||share.symbol!==proof.symbol||share.issuerId!==proof.issuerId||proof.mic!==catalog.mic||proof.scope!=='EXPLICIT_CURRENT_ISSUER_FACTS'||metadataSha256!==hash(fields)||!/^[a-f0-9]{64}$/.test(proof.sourceSha256??'')||!/^[a-f0-9]{64}$/.test(proof.authoritySha256??'')||!Number.isFinite(Date.parse(proof.retrievedAt))||Date.parse(proof.retrievedAt)>Date.parse(report.reviewedAt)||proof.excerpts.join(' ').split(/\s+/).length>25)throw Error('ISSUER_DOCUMENT_REVIEW_CHANGED');
  if(!/^https:\/\//.test(proof.sourceUrl)||!proof.authorityUrl?.startsWith('https://www.wienerborse.at/')||!proof.authorityUrl.includes(share.isin)||!['EXCHANGE_LINK','EXCHANGE_AJAX_LINK','EXCHANGE_IR_CONTACT_DOMAIN'].includes(proof.domainBinding)||['EXCHANGE_AJAX_LINK','EXCHANGE_IR_CONTACT_DOMAIN'].includes(proof.domainBinding)&&!/^[a-f0-9]{64}$/.test(proof.authoritySupplementSha256??''))throw Error('ISSUER_DOCUMENT_AUTHORITY');
  if(proof.domainBinding==='EXCHANGE_IR_CONTACT_DOMAIN'&&(proof.isin!=='AT0000728209'||proof.issuerContactDomain!=='manner.com'||!/^https:\/\/(?:[a-z0-9-]+\.)*manner\.com\//.test(proof.sourceUrl)))throw Error('ISSUER_DOCUMENT_CONTACT_DOMAIN');
  if(proof.primaryListing){if(!proof.identityInIssuerDocument||proof.primaryListing!==catalog.mic||!proof.excerpts.includes('Prim. listing: Vienna Stock Exchange'))throw Error('ISSUER_DOCUMENT_PRIMARY_SCOPE');share.primaryListingStatus='VERIFIED_PRIMARY';share.primaryListingEvidence=proof.sourceUrl;share.primaryListingDocumentSha256=metadataSha256;}
  if(proof.activity){if(!proof.activityEvidenceExcerpt||!proof.excerpts.includes(proof.activityEvidenceExcerpt))throw Error('ISSUER_DOCUMENT_ACTIVITY_REQUIRED');share.operatingCompanyStatus='VERIFIED_OPERATING';share.operatingCompanyEvidence=proof.sourceUrl;share.operatingActivity=proof.activity;share.operatingCompanyReviewDecision='OPERATING_BUSINESS_ISSUER_DOCUMENT';share.operatingCompanyDocumentSha256=metadataSha256;delete share.operatingCompanyProfileSha256;}
 }
 return {...catalog,shares};
}
