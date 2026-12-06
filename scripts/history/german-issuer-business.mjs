import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
// Individually reviewed issuer security-reference pages. This is a research allowlist,
// not a price-provider approval or an inference of a primary listing.
export const germanIssuerAuthorities={
 DE0005140008:'https://investor-relations.db.com/share/share-information/share-information',
 DE0005190003:'https://www.bmwgroup.com/en/investor-relations/aktie.html',
 DE0007100000:'https://group.mercedes-benz.com/investors/share/',
 DE0008430026:'https://www.munichre.com/en/company/investors/shares.item-10214c02cd4b6f0efbde93202648b8f7.html',
 DE0005557508:'https://www.telekom.com/en/about-us/company-profile',
 DE0007164600:'https://www.sap.com/investors/en/stock/basic-data.html',
 DE0007236101:'https://www.siemens.com/en-us/company/investor-relations/share-bonds-rating/basic-data-key-share-figures/',
 DE000BASF111:'https://www.basf.com/global/en/investors/share-and-adrs/share-overview',
 DE0006231004:'https://www.infineon.com/about/investor/corporate-governance/managers-transactions',
 DE0005552004:'https://group.dhl.com/en/investors/shares/share-performance.html',
 DE0007037129:'https://www.rwe.com/en/investor-relations/rwe-share/share-at-a-glance/',
};
const text=raw=>cleanProfile(raw.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<!--[\s\S]*?-->/g,' '));
function bound(authorityUrl,sourceUrl){const a=new URL(authorityUrl),s=new URL(sourceUrl),domain=a.hostname.replace(/^(www|group|investor-relations)\./,'');return a.protocol==='https:'&&s.protocol==='https:'&&(s.hostname===domain||s.hostname.endsWith('.'+domain));}
export function projectGermanIssuerBusiness(source,authority,share,{excerpt,activity,issuerNameExcerpt}={}){
 if(authority.url!==germanIssuerAuthorities[share.isin]||hash(authority.raw)!==authority.sha256||hash(source.raw)!==source.sha256||!bound(authority.url,source.url))throw Error('GERMAN_BUSINESS_SOURCE');
 const stock=text(authority.raw).replace(/\b([A-Z]{2})\s+([A-Z0-9]{9}\d)\b/g,'$1$2'),body=text(source.raw);
 if(!new RegExp('\\b'+share.isin.split('').join('\\s*')+'\\b').test(stock)||!issuerNameExcerpt||!stock.includes(issuerNameExcerpt)||!activity||!excerpt||!body.includes(excerpt)||excerpt.split(/\s+/).length>25||excerpt.split(/\s+/).length<5||!Number.isFinite(Date.parse(source.retrievedAt))||!Number.isFinite(Date.parse(authority.retrievedAt)))throw Error('GERMAN_BUSINESS_FACTS');
 const proof={schemaVersion:1,scope:'REVIEWED_GERMAN_ISSUER_BUSINESS_ONLY',mic:'XETR',isin:share.isin,issuerId:share.issuerId,symbol:share.symbol,authorityUrl:authority.url,authoritySha256:authority.sha256,authorityRetrievedAt:authority.retrievedAt,sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,issuerNameExcerpt,identityBinding:'REVIEWED_ISSUER_SECURITY_PAGE_EXACT_ISIN',excerpt,activity,primaryListingVerified:false};return {...proof,metadataSha256:hash(proof)};
}
export function applyGermanIssuerBusinesses(catalog,report){
 if(catalog.mic!=='XETR'||report?.scope!=='REVIEWED_GERMAN_ISSUER_BUSINESS_REPORT'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('GERMAN_BUSINESS_REPORT');
 const shares=catalog.shares.map(s=>({...s}));for(const p of report.results){const share=shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;if(!share||p.scope!=='REVIEWED_GERMAN_ISSUER_BUSINESS_ONLY'||p.mic!=='XETR'||p.issuerId!==share.issuerId||p.symbol!==share.symbol||p.authorityUrl!==germanIssuerAuthorities[p.isin]||p.identityBinding!=='REVIEWED_ISSUER_SECURITY_PAGE_EXACT_ISIN'||!bound(p.authorityUrl,p.sourceUrl)||p.primaryListingVerified!==false||metadataSha256!==hash(fields)||![p.sourceSha256,p.authoritySha256].every(s=>/^[a-f0-9]{64}$/.test(s??''))||![p.retrievedAt,p.authorityRetrievedAt].every(s=>Number.isFinite(Date.parse(s))&&Date.parse(s)<=Date.parse(report.reviewedAt))||!p.activity||p.excerpt.split(/\s+/).length>25)throw Error('GERMAN_BUSINESS_REVIEW_PROOF');share.operatingCompanyStatus='VERIFIED_OPERATING';share.operatingCompanyEvidence=p.sourceUrl;share.operatingActivity=p.activity;share.operatingCompanyReviewDecision='OPERATING_BUSINESS_ISSUER_DOCUMENT';share.operatingCompanyDocumentSha256=p.metadataSha256;}
 return {...catalog,shares};
}
