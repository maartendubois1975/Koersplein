import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
import {projectCompanyProfile} from './company-profile-review.mjs';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function profileUrl(share,mic){
 if(mic==='XMAD'&&/^[A-Z0-9]{5}$/.test(share.sourceCompanyKey??''))return 'https://apiweb.bolsasymercados.es/Market/v1/EQ/CompanyData/Profile?companyKey='+share.sourceCompanyKey;
 if(mic==='XWBO'){const url=new URL(share.listingSourceUrl);if(url.origin==='https://www.wienerborse.at'&&url.pathname.startsWith('/en/stock-')&&url.pathname.includes(share.isin))return url.href;}
 throw Error('PROFILE_COLLECTION_IDENTITY_OR_ROUTE');
}
// Manual research collector, deliberately outside the two-market daily matrix.
// Fetch failures are isolated. Output contains reference metadata, no quote page,
// no automatic business classification and no primary-listing approval.
export async function collectCompanyProfiles(catalog,{fetchImpl=globalThis.fetch,now=()=>new Date(),paceMs=400}={}){
 if(!['XWBO','XMAD'].includes(catalog?.mic)||!Array.isArray(catalog.shares)||!catalog.shares.length||new Set(catalog.shares.map(s=>s.isin)).size!==catalog.shares.length||catalog.shares.some(s=>!s.issuerId||!s.symbol||!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s.isin)))throw Error('PROFILE_COLLECTION_CATALOG');
 const urls=catalog.shares.map(s=>profileUrl(s,catalog.mic)),results=new Array(urls.length);let cursor=0;
 async function fetchSource(url){const response=await fetchImpl(url,{signal:AbortSignal.timeout(25000),headers:{'Accept-Language':'en'}});if(!response.ok)throw Error('PROFILE_HTTP_'+response.status);const raw=await response.text();return {url,raw,retrievedAt:now().toISOString(),sha256:createHash('sha256').update(raw).digest('hex')};}
 await Promise.all([0,1].map(async()=>{for(;;){const index=cursor++;if(index>=urls.length)return;const share=catalog.shares[index],url=urls[index];
  try{let source=await fetchSource(url),profile=projectCompanyProfile(source,share,catalog.mic),fallbackUsed=false;
   if(catalog.mic==='XWBO'&&!profile.profileWords){const german=source.raw.match(/<link\b[^>]*hreflang="de"[^>]*href="([^"]+)"/i)?.[1];
    if(german){const target=new URL(german);if(target.origin!=='https://www.wienerborse.at'||!target.pathname.startsWith('/aktien-')||!target.pathname.includes(share.isin))throw Error('PROFILE_GERMAN_ROUTE_MISMATCH');
     source=await fetchSource(target.href);profile=projectCompanyProfile(source,share,catalog.mic);fallbackUsed=true;}
   }
   results[index]={isin:share.isin,symbol:share.symbol,status:profile.profileWords?'PROFILE_REVIEW_PENDING':'SOURCE_PROFILE_MISSING',fallbackUsed,profile};
  }catch(error){results[index]={isin:share.isin,symbol:share.symbol,status:'SOURCE_ERROR',sourceUrl:url,error:error.message};}
  if(paceMs>0)await pause(paceMs);
 }}));
 return {schemaVersion:1,scope:'UNREVIEWED_COMPANY_REFERENCE_PROFILES',mic:catalog.mic,collectedAt:now().toISOString(),publicationApproved:false,results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2),mic=args[args.indexOf('--market')+1],output=args[args.indexOf('--output')+1];
 if(!args.includes('--market')||!args.includes('--output')||!['XWBO','XMAD'].includes(mic)||!output)throw Error('Usage: --market XWBO|XMAD --output <research-json>');
 const contracts=JSON.parse(await fs.readFile(new URL('../../data/company-register-contracts.json',import.meta.url))),contract=contracts.catalogPreviews[mic];
 const catalog=JSON.parse(await fs.readFile(new URL('../../data/'+contract.file,import.meta.url)));
 const result=await collectCompanyProfiles(catalog);await fs.writeFile(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({market:mic,companies:result.results.length,sourceErrors:result.results.filter(r=>r.status==='SOURCE_ERROR').length,output}));
}
