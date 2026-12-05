import {createHash} from 'node:crypto';
import {validLei} from './issuer-identity.mjs';
const hash=raw=>createHash('sha256').update(raw).digest('hex');
// GLEIF's documented exact ISIN filter is the mapping authority. An inverse
// /isins response can contain thousands of issues; its first page's absence
// must not be interpreted as a contradictory relationship.
export function verifyGleifIssuer(entry,responses,{asOf}={}){
 if(!entry.sourceUrl||!entry.sourceSha256)return {status:entry.status??'SOURCE_ERROR',isin:entry.isin};
 const url=new URL(entry.sourceUrl);
 if(url.origin!=='https://api.gleif.org'||url.pathname!=='/api/v1/lei-records'||url.searchParams.get('filter[isin]')!==entry.isin)throw Error('GLEIF_MAPPING_REQUEST_MISMATCH');
 const matches=responses.filter(r=>r.url===entry.sourceUrl&&r.sha256===entry.sourceSha256);
 if(!matches.length||matches.some(r=>hash(r.raw)!==entry.sourceSha256))throw Error('GLEIF_MAPPING_SOURCE_CHANGED');
 const doc=JSON.parse(matches[0].raw),copy=doc.meta?.goldenCopy?.publishDate;
 if(!Number.isFinite(Date.parse(copy))||!Number.isFinite(Date.parse(asOf))||new Date(copy)>new Date(asOf))throw Error('GLEIF_MAPPING_FUTURE_OR_INVALID_COPY');
 if(doc.meta?.pagination?.total!==doc.data?.length)throw Error('GLEIF_MAPPING_INCOMPLETE_PAGE');
 if(doc.data.length!==1)return {status:doc.data.length?'AMBIGUOUS_MAPPING':'ISIN_NOT_MAPPED',isin:entry.isin};
 const entity=doc.data[0],lei=entity.id,attributes=entity.attributes;
 if(entity.type!=='lei-records'||lei!==entry.lei||!validLei(lei)||attributes?.lei!==lei||!attributes.entity?.legalName?.name)throw Error('GLEIF_MAPPING_ENTITY_MISMATCH');
 for(const field of ['first','last'])if(doc.links?.[field]&&new URL(doc.links[field]).searchParams.get('filter[isin]')!==entry.isin)throw Error('GLEIF_MAPPING_RESPONSE_SCOPE');
 if(attributes.entity.status!=='ACTIVE')return {status:'ENTITY_NOT_ACTIVE',isin:entry.isin,lei};
 if(attributes.entity.category==='FUND'||attributes.entity.category==='BRANCH')return {status:'ENTITY_CATEGORY_REVIEW_REQUIRED',isin:entry.isin,lei};
 let inverseConfirmed=false;
 if(entry.relationshipUrl&&entry.relationshipSha256){
  const saved=responses.filter(r=>r.url===entry.relationshipUrl&&r.sha256===entry.relationshipSha256);
  if(!saved.length||saved.some(r=>hash(r.raw)!==entry.relationshipSha256))throw Error('GLEIF_INVERSE_SOURCE_CHANGED');
  inverseConfirmed=JSON.parse(saved[0].raw).data.some(row=>row.type==='isins'&&row.attributes?.isin===entry.isin&&row.attributes.lei===lei);
 }
 return {status:'VERIFIED_ISSUER_IDENTITY',isin:entry.isin,issuerId:'LEI:'+lei,lei,legalName:attributes.entity.legalName.name,
   entityStatus:attributes.entity.status,entityCategory:attributes.entity.category,registrationStatus:attributes.registration.status,
   mappingMethod:'GLEIF_EXACT_ISIN_FILTER',inverseConfirmed,sourceUrl:entry.sourceUrl,sourceSha256:entry.sourceSha256,goldenCopy:copy,
   currentPrimaryListingVerified:false,operatingCompanyVerified:false};
}
