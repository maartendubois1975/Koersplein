import fs from 'node:fs/promises';
import {applyEuropeanPrimaryDeclarations} from './european-primary-declaration.mjs';
import {applyIssuerDocumentReviews} from './issuer-document-review.mjs';
import {applyViennaNonOperatingReview} from './vienna-non-operating-review.mjs';
import {applyFinancialHoldingReviews} from './issuer-financial-holding-review.mjs';
const read=async p=>JSON.parse(await fs.readFile(p));
// Reconstruct the original input of complete historical profile reviews, then
// replay later issuer evidence and exclusions. Do not silently drop old cases.
export async function restoreHistoricBusinessCatalog(catalog,dir){
 const files=catalog.mic==='XWBO'?['excluded-issuer-followup-2026-12-06.json','excluded-financial-holding-2026-12-06.json']:['excluded-financial-holding-2026-12-06.json'];
 const shares=[...catalog.shares];for(const file of files)for(const r of (await read(dir+file)).excluded)if(!shares.some(s=>s.isin===r.share.isin))shares.push(r.share);return {...catalog,shares};
}
export async function finishBusinessSupplements(catalog,dir){
 if(catalog.mic==='XWBO'){
  for(const file of ['issuer-document-review-2026-12-05.json','issuer-business-followup-2026-12-06.json','emerald-business-review-2026-12-06.json'])catalog=applyIssuerDocumentReviews(catalog,await read(dir+file));
  catalog=applyEuropeanPrimaryDeclarations(catalog,await read(dir+'erste-primary-review-2026-12-06.json'));
  catalog=applyViennaNonOperatingReview(catalog,await read(dir+'non-operating-review-2026-12-06.json')).catalog;
 }
 return applyFinancialHoldingReviews(catalog,await read(dir+'financial-holding-review-2026-12-06.json')).catalog;
}
