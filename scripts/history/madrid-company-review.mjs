import {createHash} from 'node:crypto';
const metadataHash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
const digest=/^[a-f0-9]{64}$/;const isinPattern=/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;
export const bmeListedCompaniesUrl='https://apiweb.bolsasymercados.es/Market/v1/EQ/ListedCompanies?tradingSystem=SIBE&page=0&pageSize=0';
export function reviewMadridCompanies(directory,review,{approvedIsins=[]}={}){
 const doc=directory?.metadata;
 if(directory?.scope!=='BME_REFERENCE_METADATA_ONLY'||directory.sourceUrl!==bmeListedCompaniesUrl||!digest.test(directory.sourceSha256??'')||
    doc?.params?.tradingSystem!=='SIBE'||doc.params.page!==0||doc.params.pageSize!==0||doc.hasMoreResults!==false||
    directory.metadataSha256!==metadataHash(doc)||!Array.isArray(doc.data)||doc.totalResults!==doc.data.length||!doc.data.length)throw Error('BME_DIRECTORY_INCOMPLETE_OR_UNSCOPED');
 if(new Set(doc.data.map(r=>r.isin)).size!==doc.data.length||new Set(doc.data.map(r=>r.companyKey)).size!==doc.data.length)throw Error('BME_DIRECTORY_DUPLICATE');
 if(review?.scope!=='BME_MAIN_MARKET_COMPANY_IDENTITY_REVIEW'||review.market!=='XMAD'||review.results?.length!==doc.data.length||
    new Set(review.results.map(r=>r.listing.isin)).size!==doc.data.length)throw Error('BME_IDENTITY_REVIEW_INCOMPLETE');
 const admitted=new Set(approvedIsins),shares=[],excluded=[];
 for(const row of doc.data){
  if(!isinPattern.test(row.isin)||!/^[A-Z0-9]{5}$/.test(row.companyKey)||!row.name||row.tradingSystem!=='SIBE')throw Error('BME_DIRECTORY_IDENTITY');
  const proof=review.results.find(r=>r.listing.isin===row.isin);if(!proof||proof.listing.companyKey!==row.companyKey||proof.listing.name!==row.name)throw Error('BME_REVIEW_CONTEXT_MISMATCH');
  let reason;
  if(admitted.has(row.isin))reason='ALREADY_APPROVED_OTHER_MARKET';
  else if(!row.isin.startsWith('ES'))reason='FOREIGN_PRIMARY_LISTING_REVIEW_REQUIRED';
  else if(proof.error||!proof.basic||!proof.share)reason='SOURCE_IDENTITY_NOT_CONFIRMED';
  else {
   const basic=proof.basic.data,share=proof.share.data;
   if(proof.basic.url!=='https://apiweb.bolsasymercados.es/Market/v1/EQ/CompanyData/BasicData?companyKey='+row.companyKey||
      proof.share.url!=='https://apiweb.bolsasymercados.es/Market/v1/EQ/ShareDetailsInfo?isin='+row.isin||
      !digest.test(proof.basic.sourceSha256??'')||!digest.test(proof.share.sourceSha256??'')||
      proof.basic.metadataSha256!==metadataHash(basic)||proof.share.metadataSha256!==metadataHash(share)||
      basic.companyKey!==row.companyKey||share.issuerCode!==row.companyKey||share.isin!==row.isin||
      basic.tradingSystem!=='SIBE'||share.tradingSystem!=='SIBE'||share.currency!=='EUR'||!share.ticker)throw Error('BME_LISTING_PROOF_MISMATCH');
   if(basic.listed!==true)reason='NOT_CURRENTLY_LISTED';
   else if(basic.mainShareISIN!==row.isin)reason='ADDITIONAL_ISSUER_SHARE_LINE';
   else if(share.active!=='')reason='SOURCE_ACTIVITY_FLAG_REVIEW_REQUIRED';
   else if(/\bSICAV\b|\bETF\b|\bFONDO\b/i.test(row.name))reason='FUND_OR_ETF_REVIEW_REQUIRED';
   else shares.push({name:row.name,company:row.name,isin:row.isin,symbol:share.ticker,ticker:share.ticker,primaryMic:'XMAD',mic:'XMAD',currency:'EUR',
     issuerId:'BME:'+row.companyKey,issuerEvidence:proof.basic.url,listingSourceUrl:proof.share.url,listingSourceSha256:proof.share.sourceSha256,
     segment:'BME Main Market SIBE',primaryListingStatus:'RESEARCH_CANDIDATE',operatingCompanyStatus:'REVIEW_PENDING',sourceListed:true,
     sourceCompanyKey:row.companyKey,sourceMainShareISIN:basic.mainShareISIN});
  }
  if(reason)excluded.push({isin:row.isin,name:row.name,companyKey:row.companyKey,reason,activityFlag:proof.share?.data?.active??null});
 }
 if(new Set(shares.map(s=>s.symbol)).size!==shares.length||new Set(shares.map(s=>s.issuerId)).size!==shares.length)throw Error('BME_SELECTED_DUPLICATE_ISSUER_OR_SYMBOL');
 return {catalog:{mic:'XMAD',exchange:'BME Madrid Main Market',currency:'EUR',reviewedOn:review.reviewedAt.slice(0,10),publicationApproved:false,shares:shares.sort((a,b)=>a.isin.localeCompare(b.isin))},excluded};
}
