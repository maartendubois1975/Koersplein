import {createHash} from 'node:crypto';import {cleanProfile} from './company-profile-review.mjs';import {parseViennaListingHeader} from './vienna-company-review.mjs';
const hash=raw=>createHash('sha256').update(typeof raw==='string'?raw:JSON.stringify(raw)).digest('hex');
export const viennaIssuerReferenceForm={type:'1','ajax-call':'1','params[c2097][action]':'index','params[c2097][url-data]':''};
export function viennaIssuerReferenceFields(html){
 const field=label=>html.match(new RegExp(label+'\\s*</div>\\s*<div[^>]*class=[\\\"\\\']vertical-value[^>]*>([\\s\\S]*?)</div>','i'))?.[1]??'';
 const companyName=cleanProfile(field('Company')),websiteHtml=field('Website'),href=websiteHtml.match(/href="(https?:\/\/[^"\s]+)"/i)?.[1];
 return {companyName,website:href?new URL(href.replaceAll('&amp;','&')).href:null};
}
export function projectViennaIssuerReference(share,authority,supplement){
 const header=parseViennaListingHeader(authority.raw,share.isin,{allowGerman:true});const url=new URL(authority.url);
 if(url.origin!=='https://www.wienerborse.at'||!url.pathname.endsWith('/company-profile/')||!url.pathname.includes(share.isin)||header.symbol!==share.symbol)throw Error('VIENNA_ISSUER_REFERENCE_IDENTITY');
 if(hash(authority.raw)!==authority.sha256||supplement.url!==authority.url||supplement.method!=='POST'||JSON.stringify(supplement.form)!==JSON.stringify(viennaIssuerReferenceForm)||hash(supplement.raw)!==supplement.sha256)throw Error('VIENNA_ISSUER_REFERENCE_SOURCE');
 const html=JSON.parse(supplement.raw).c2097?.content;if(typeof html!=='string')throw Error('VIENNA_ISSUER_REFERENCE_PAYLOAD');
 const {companyName,website}=viennaIssuerReferenceFields(html);
 if(website){const parsed=new URL(website);if(parsed.username||parsed.password)throw Error('VIENNA_ISSUER_REFERENCE_WEBSITE');}
 if(!companyName)throw Error('VIENNA_ISSUER_REFERENCE_COMPANY_MISSING');
 const proof={schemaVersion:1,scope:'EXCHANGE_ISSUER_REFERENCE_METADATA_ONLY',mic:'XWBO',isin:share.isin,symbol:share.symbol,issuerId:share.issuerId,companyName,website,status:website?'ISSUER_WEBSITE_BOUND':'ISSUER_WEBSITE_MISSING',sourceUrl:authority.url,sourceSha256:authority.sha256,responseSha256:supplement.sha256,retrievedAt:supplement.retrievedAt,request:{method:'POST',form:viennaIssuerReferenceForm}};
 return {...proof,metadataSha256:hash(proof)};
}
export async function collectViennaIssuerReferences(shares,{fetchImpl=globalThis.fetch,now=()=>new Date()}={}){
 const results=new Array(shares.length),rawSources=[];let cursor=0;
 if(!shares.length||new Set(shares.map(s=>s.isin)).size!==shares.length)throw Error('VIENNA_ISSUER_REFERENCE_CATALOG');
 await Promise.all([0,1].map(async()=>{for(;;){const i=cursor++;if(i>=shares.length)return;const share=shares[i],url=share.listingSourceUrl+'company-profile/';
  try{const target=new URL(url);if(target.origin!=='https://www.wienerborse.at'||!target.pathname.startsWith('/en/stock-')||!target.pathname.includes(share.isin))throw Error('VIENNA_ISSUER_REFERENCE_ROUTE');const get=await fetchImpl(url,{signal:AbortSignal.timeout(25000)});if(!get.ok)throw Error('REFERENCE_HTTP_'+get.status);const raw=await get.text(),authority={url,raw,retrievedAt:now().toISOString(),sha256:hash(raw)};
   // Validate the actual page identity before requesting its issuer module.
   const identity=parseViennaListingHeader(raw,share.isin,{allowGerman:true});if(identity.symbol!==share.symbol)throw Error('VIENNA_ISSUER_REFERENCE_IDENTITY');
   const response=await fetchImpl(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8','X-Requested-With':'XMLHttpRequest','Referer':url},body:new URLSearchParams(viennaIssuerReferenceForm).toString(),signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('REFERENCE_HTTP_'+response.status);
   const body=await response.text(),supplement={url,method:'POST',form:viennaIssuerReferenceForm,raw:body,retrievedAt:now().toISOString(),sha256:hash(body)};
   results[i]=projectViennaIssuerReference(share,authority,supplement);rawSources.push({isin:share.isin,authority,supplement});
  }catch(error){results[i]={isin:share.isin,symbol:share.symbol,status:'SOURCE_ERROR',error:error.message};}
 }}));
 return {report:{schemaVersion:1,scope:'UNREVIEWED_EXCHANGE_ISSUER_REFERENCE_METADATA',mic:'XWBO',reviewedAt:now().toISOString(),results},rawSources};
}
