import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const specs={
 DE0005190003:{url:'https://www.bmwgroup.com/en/investor-relations/aktie.html',issuer:'BMW AG',effectiveDate:'2026-06-30',shareClass:'ORDINARY',previousIsin:null,excerpts:['conversion of preferred shares into ordinary shares','30 June 2026 represents the final trading day for the preferred shares.']},
 DE000PFSE253:{url:'https://www.pfisterer.com/en/shareprice',issuer:'PFISTERER Holding SE',effectiveDate:'2026-10-08',shareClass:'REGISTERED_NO_PAR_VALUE',previousIsin:'DE000PFSE212',excerpts:['ISIN old: DE000PFSE212; new: DE000PFSE253','as registered shares','since October 8, 2026']},
 DE000FRE5EN2:{url:'https://www.fresenius.com/Fresenius-transitions-to-registered-shares',issuer:'Fresenius SE & Co. KGaA',effectiveDate:'2026-08-13',shareClass:'REGISTERED_ORDINARY',previousIsin:null,excerpts:['From August 13, 2026, Fresenius shares will be traded as registered shares.','The new ISIN DE000FRE5EN2']},
};
// Metadata supplements only. An ISIN conversion never joins price series,
// establishes current trading, or permits automatic feed admission.
export function projectIssuerShareClass(source,share){
 const spec=specs[share.isin],text=cleanProfile(source.raw);
 if(!spec||source.url!==spec.url||hash(source.raw)!==source.sha256||!text.includes(spec.issuer)||spec.excerpts.some(e=>!text.includes(e))||!Number.isFinite(Date.parse(source.retrievedAt))||source.retrievedAt.slice(0,10)<spec.effectiveDate)throw Error('SHARE_CLASS_SOURCE');
 const proof={scope:'DATED_ISSUER_SHARE_CLASS_CONVERSION',mic:'XETR',isin:share.isin,issuerId:share.issuerId,symbol:share.symbol,sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,effectiveDate:spec.effectiveDate,previousIsin:spec.previousIsin,shareClass:spec.shareClass,excerpts:spec.excerpts,currentTradingVerified:false,primaryListingVerified:false,priceHistoryJoinApproved:false};
 return {...proof,metadataSha256:hash(proof)};
}
export function applyIssuerShareClasses(catalog,report){
 if(catalog.mic!=='XETR'||report.scope!=='REVIEWED_ISSUER_SHARE_CLASSES'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('SHARE_CLASS_REPORT');
 const shares=catalog.shares.map(s=>({...s}));
 for(const p of report.results){const spec=specs[p.isin],s=shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;
  if(!spec||!s||p.scope!=='DATED_ISSUER_SHARE_CLASS_CONVERSION'||p.mic!==catalog.mic||p.symbol!==s.symbol||p.issuerId!==s.issuerId||p.sourceUrl!==spec.url||p.effectiveDate!==spec.effectiveDate||p.previousIsin!==spec.previousIsin||p.shareClass!==spec.shareClass||JSON.stringify(p.excerpts)!==JSON.stringify(spec.excerpts)||p.excerpts.join(' ').split(/\s+/).length>25||metadataSha256!==hash(fields)||!/^[a-f0-9]{64}$/.test(p.sourceSha256??'')||!Number.isFinite(Date.parse(p.retrievedAt))||Date.parse(p.retrievedAt)>Date.parse(report.reviewedAt)||p.effectiveDate>p.retrievedAt.slice(0,10)||p.currentTradingVerified!==false||p.primaryListingVerified!==false||p.priceHistoryJoinApproved!==false)throw Error('SHARE_CLASS_REVIEW_CHANGED');
  s.shareClassStatus='VERIFIED_SHARE_CLASS';s.shareClass=p.shareClass;s.shareClassEffectiveDate=p.effectiveDate;s.shareClassPreviousIsin=p.previousIsin;s.shareClassEvidence=p.sourceUrl;s.shareClassDocumentSha256=p.metadataSha256;
 }
 return {...catalog,reviewedOn:report.reviewedAt.slice(0,10),shares};
}
