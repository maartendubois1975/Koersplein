import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
// Individually reviewed documents, not a financial-ratio classifier. A small
// stake or zero revenue alone never establishes a non-operating business.
const specs={
 "AT0000640552": {
  "mic": "XWBO",
  "issuerId": "LEI:529900A6YC3XCIFPE972",
  "title": "Burgenland Holding",
  "reportPeriodEnd": "2026-03-31",
  "publishedOn": "2026-05-28",
  "documentPages": [
   2,
   6,
   8
  ],
  "decision": "NON_OPERATING_MINORITY_HOLDING",
  "minorityHolding": {
   "name": "Burgenland Energie AG",
   "percentage": 49
  },
  "excerpts": [
   "Die Gesellschaft beschäftigt keine eigenen Mitarbeitenden.",
   "Die Beteiligungserträge der Burgenland Holding Aktiengesellschaft umfassten in der Berichtsperiode die Dividendenausschüttung"
  ],
  "rationale": "No owned operating workforce; 49% energy-company interest and dividend/interest-based holding activity. The operating energy company is a separate entity.",
  "sourceUrl": "https://www.burgenlandholding.at/getmedia/6fac5af0-9f03-47a9-94ab-350ceeb79f2e/BuHo_Halbjahresfinanzbericht_2025-26.pdf",
  "sourceSha256": "e2b0dae5b4b7ab8b27a29160ee5984b4fd4e571d9fedaf8c1fb0ba525bf0c414",
  "textSha256": "405d11e69e1d02095d427b0ba800a0ab8b2337559b4c5734e5b0d531d8a9ff0e"
 },
 "ES0169350016": {
  "mic": "XMAD",
  "issuerId": "BME:69350",
  "title": "PESCANOVA, S.A.",
  "reportPeriodEnd": "2026-08-31",
  "publishedOn": "2026-10-24",
  "documentPages": [
   1,
   7,
   8
  ],
  "decision": "NON_OPERATING_RESIDUAL_HOLDING",
  "minorityHolding": {
   "name": "Nueva Pescanova, S.L.",
   "percentage": 0.08
  },
  "excerpts": [
   "correspondientes principalmente a parte del apoyo anual que la sociedad debe recibir de Nueva Pescanova, S.L."
  ],
  "rationale": "Dedicated issuer Q3 filing reports no sales, annual support under the segregation agreements and a residual 0.08% interest. Do not attribute Nueva Pescanova fish production to the separately listed legacy issuer.",
  "sourceUrl": "https://www.cnmv.es/webservices/verdocumento/ver?t=%7B7a8d8b99-4540-48e2-98d4-89e32cd061b9%7D",
  "sourceSha256": "a09f398bda442f4b8028661bb75298b7e98230295d76a5aa89c891be9602a5ce",
  "textSha256": "562cfa43ddbf1bb705b080ff8f37b23ed6513be3e7c4635ebe97275c845df65f",
  "reportedSalesZero": true
 }
};
export function projectFinancialHolding(source,share,{identityReference}={}){
 const spec=specs[share.isin],text=cleanProfile(source.text);
 if(!spec||share.issuerId!==spec.issuerId||source.url!==spec.sourceUrl||!Buffer.isBuffer(source.bytes)||source.bytes.subarray(0,5).toString()!=='%PDF-'||hash(source.bytes)!==spec.sourceSha256||hash(source.text)!==spec.textSha256||!text.includes(spec.title)||spec.excerpts.some(e=>!text.includes(e))||!Number.isFinite(Date.parse(source.retrievedAt))||source.retrievedAt.slice(0,10)<spec.publishedOn)throw Error('FINANCIAL_HOLDING_DOCUMENT');
 let binding=null;
 if(spec.mic==='XMAD'){
  if(identityReference?.url!=='https://apiweb.bolsasymercados.es/Market/v1/EQ/CompanyData/BasicData?companyKey=69350'||hash(identityReference.raw)!==identityReference.sha256||!source.text.trimStart().startsWith('PESCANOVA, S.A.'))throw Error('FINANCIAL_HOLDING_ISSUER_BINDING');
  const b=JSON.parse(identityReference.raw);if(b.companyKey!=='69350'||b.mainShareISIN!==share.isin||b.name!=='PESCANOVA, S.A.'||b.listed!==true)throw Error('FINANCIAL_HOLDING_ISSUER_BINDING');
  binding={scope:'BME_MAIN_ISIN_AND_EXACT_ISSUER_TITLE',companyKey:b.companyKey,mainShareISIN:b.mainShareISIN,name:b.name,sourceUrl:identityReference.url,sourceSha256:identityReference.sha256,retrievedAt:identityReference.retrievedAt};
 }else if(!text.includes(share.isin))throw Error('FINANCIAL_HOLDING_ISSUER_BINDING');
 const p={scope:'EXPLICIT_REVIEWED_NON_OPERATING_ISSUER',isin:share.isin,symbol:share.symbol,...spec,retrievedAt:source.retrievedAt,identityReference:binding,extraction:'pdftotext -layout; selected pages visually reviewed',listingInactive:false,publicPriceFeedApproved:false};return {...p,metadataSha256:hash(p)};
}
export function applyFinancialHoldingReviews(catalog,report){
 if(report.scope!=='REVIEWED_ISSUER_FINANCIAL_HOLDINGS'||report.mic!==catalog.mic||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||!report.results.length||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('FINANCIAL_HOLDING_REPORT');
 const excluded=[];
 for(const p of report.results){const spec=specs[p.isin],share=catalog.shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;
  if(!spec||!share||p.scope!=='EXPLICIT_REVIEWED_NON_OPERATING_ISSUER'||p.mic!==catalog.mic||p.symbol!==share.symbol||p.issuerId!==share.issuerId||metadataSha256!==hash(fields)||Object.entries(spec).some(([k,v])=>JSON.stringify(p[k])!==JSON.stringify(v))||p.listingInactive!==false||p.publicPriceFeedApproved!==false||p.excerpts.join(' ').split(/\s+/).length>25||!Number.isFinite(Date.parse(p.retrievedAt))||p.retrievedAt.slice(0,10)<p.publishedOn||Date.parse(p.retrievedAt)>Date.parse(report.reviewedAt))throw Error('FINANCIAL_HOLDING_REVIEW_CHANGED');
  if(p.mic==='XMAD'){const b=p.identityReference;if(b?.scope!=='BME_MAIN_ISIN_AND_EXACT_ISSUER_TITLE'||b.companyKey!=='69350'||b.mainShareISIN!==p.isin||b.name!==p.title||b.sourceUrl!=='https://apiweb.bolsasymercados.es/Market/v1/EQ/CompanyData/BasicData?companyKey=69350'||!/^[a-f0-9]{64}$/.test(b.sourceSha256??'')||!Number.isFinite(Date.parse(b.retrievedAt))||Date.parse(b.retrievedAt)>Date.parse(report.reviewedAt))throw Error('FINANCIAL_HOLDING_ISSUER_BINDING');}
  excluded.push({share,reason:p.decision,proof:p});
 }
 const removed=new Set(excluded.map(r=>r.share.isin));return {catalog:{...catalog,reviewedOn:report.reviewedAt.slice(0,10),shares:catalog.shares.filter(s=>!removed.has(s.isin))},excluded};
}
