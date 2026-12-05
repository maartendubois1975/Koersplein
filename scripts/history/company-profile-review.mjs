import {createHash} from 'node:crypto';
import {parseViennaListingHeader} from './vienna-company-review.mjs';
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
export const cleanProfile=value=>String(value??'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#039;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;|\u00a0/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g,' ').trim();
// Retain identifier metadata and a bounded audit excerpt. Entire quote pages and
// long copyrighted company descriptions are deliberately not republished.
export function projectCompanyProfile(source,share,mic,{offset=0}={}){
 const url=new URL(source.url);let text,identity;
 if(mic==='XWBO'){
  if(url.origin!=='https://www.wienerborse.at'||!/^\/(en\/stock-|aktien-)/.test(url.pathname)||!url.pathname.includes(share.isin))throw Error('PROFILE_SOURCE_SCOPE');
  identity=parseViennaListingHeader(source.raw,share.isin,{allowGerman:true});if(identity.symbol!==share.symbol)throw Error('PROFILE_SYMBOL_MISMATCH');
  text=cleanProfile(source.raw.match(/<div\b[^>]*class="company-description"[^>]*>([\s\S]*?)<\/div>/i)?.[1]);
 }else if(mic==='XMAD'){
  if(url.origin!=='https://apiweb.bolsasymercados.es'||url.pathname!=='/Market/v1/EQ/CompanyData/Profile'||url.searchParams.get('companyKey')!==share.sourceCompanyKey)throw Error('PROFILE_SOURCE_SCOPE');
  const doc=JSON.parse(source.raw);if(typeof doc.profile!=='string')throw Error('PROFILE_PAYLOAD_INVALID');text=cleanProfile(doc.profile);identity={isin:share.isin,symbol:share.symbol,companyKey:share.sourceCompanyKey};
 }else throw Error('PROFILE_MARKET_UNSUPPORTED');
 if(hash(source.raw)!==source.sha256)throw Error('PROFILE_SOURCE_CHANGED');
 const words=text==='-'?[]:text.split(/\s+/).filter(Boolean);if(!Number.isInteger(offset)||offset<0||offset>words.length)throw Error('PROFILE_EXCERPT_OFFSET');
 const projection={schemaVersion:1,scope:'COMPANY_REFERENCE_PROFILE_ONLY',mic,isin:share.isin,symbol:share.symbol,issuerId:share.issuerId,identity,
 sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,profileTextSha256:hash(text),
 profileWords:words.length,excerptOffset:offset,profileExcerpt:words.slice(offset,offset+25).join(' ')};
 return {...projection,metadataSha256:hash(projection)};
}
export function applyCompanyProfileReview(catalog,report,{asOf=report?.reviewedAt}={}){
 if(report?.schemaVersion!==1||report.scope!=='REVIEWED_BUSINESS_NATURE_ONLY'||report.mic!==catalog.mic||!Array.isArray(report.results)||
  !Number.isFinite(Date.parse(asOf))||!Number.isFinite(Date.parse(report.reviewedAt))||Date.parse(report.reviewedAt)>Date.parse(asOf)||
  report.results.length!==catalog.shares.length||new Set(report.results.map(r=>r.isin)).size!==catalog.shares.length)throw Error('PROFILE_REVIEW_SCOPE_OR_COMPLETENESS');
 return {...catalog,shares:catalog.shares.map(share=>{
  const review=report.results.find(r=>r.isin===share.isin),proof=review?.profile;
  if(!proof||proof.mic!==catalog.mic||proof.isin!==share.isin||proof.symbol!==share.symbol||proof.issuerId!==share.issuerId||proof.scope!=='COMPANY_REFERENCE_PROFILE_ONLY')throw Error('PROFILE_REVIEW_IDENTITY');
  const {metadataSha256,...projection}=proof;
  if(metadataSha256!==hash(projection)||!/^[a-f0-9]{64}$/.test(proof.sourceSha256??'')||!Number.isFinite(Date.parse(proof.retrievedAt))||Date.parse(proof.retrievedAt)>Date.parse(report.reviewedAt)||proof.profileExcerpt.split(/\s+/).filter(Boolean).length>25)throw Error('PROFILE_REVIEW_PROOF_CHANGED');
  const url=new URL(proof.sourceUrl);
  if(catalog.mic==='XMAD'&&(url.origin!=='https://apiweb.bolsasymercados.es'||url.pathname!=='/Market/v1/EQ/CompanyData/Profile'||url.searchParams.get('companyKey')!==share.sourceCompanyKey||proof.identity.companyKey!==share.sourceCompanyKey)||
   catalog.mic==='XWBO'&&(url.origin!=='https://www.wienerborse.at'||!url.pathname.includes(share.isin)||proof.identity.isin!==share.isin||proof.identity.symbol!==share.symbol))throw Error('PROFILE_REVIEW_SOURCE_SCOPE');
  const next={...share,operatingCompanyStatus:'REVIEW_PENDING',operatingCompanyReviewDecision:review.decision};
  delete next.operatingCompanyEvidence;delete next.operatingActivity;delete next.operatingCompanyProfileSha256;
  if(review.decision==='OPERATING_BUSINESS'){
   if(!review.activity||proof.profileWords<8||proof.profileExcerpt.split(/\s+/).length<4||!review.rationale)throw Error('PROFILE_OPERATING_EVIDENCE_INCOMPLETE');
   next.operatingCompanyStatus='VERIFIED_OPERATING';next.operatingCompanyEvidence=proof.sourceUrl;next.operatingActivity=review.activity;next.operatingCompanyProfileSha256=proof.metadataSha256;
  }else if(!['SOURCE_PROFILE_MISSING','HOLDING_CONTROL_UNPROVEN','STALE_PROFILE_REVIEW_REQUIRED','EARLY_STAGE_ACTIVITY_REVIEW'].includes(review.decision))throw Error('PROFILE_REVIEW_DECISION_INVALID');
  return next;
 })};
}
