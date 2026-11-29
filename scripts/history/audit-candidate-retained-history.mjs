import fs from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=process.cwd();
const [manifestFile, outputDir] = process.argv.slice(2);
if (!manifestFile || !outputDir?.startsWith('research/')) throw Error('Usage: node scripts/history/audit-candidate-retained-history.mjs MANIFEST research/OUTPUT');
const {manifestResolver}=await import(root+'/market-week-core.mjs');
const {validateHistoryDocument,tradedHistoryRows}=await import(root+'/chart.js');
const {mapConcurrent}=await import(root+'/scripts/cloudflare/europe-run-policy.mjs');
const manifest=JSON.parse(await fs.readFile(manifestFile,'utf8'));
await fs.mkdir(outputDir + '/raw',{recursive:true});
const hash=x=>createHash('sha256').update(x).digest('hex');
for(const [market,file] of [['XOSL','research/oslo/2026-11-28/candidate-companies.json'],['XMIL','research/milan/2026-11-26/approved-companies.json']]){
 const catalog=JSON.parse(await fs.readFile(root+'/'+file,'utf8')),rows=[];
 await mapConcurrent(catalog.shares,6,async s=>{
  const mic=s.primaryMic,storageId=manifestResolver(manifest,mic)(s);
  const row={market,isin:s.isin,mic,symbol:s.symbol,name:s.name,storageId};
  if(!storageId){rows.push({...row,status:'NO_EXACT_RETAINED_IDENTITY'});return;}
  const url='https://koersplein.maarten-dubois1975.workers.dev/api/history/'+encodeURIComponent(storageId).replace(/%3A/g,':');
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(30000)});
   if(!r.ok)throw Error('HTTP_'+r.status);
   const raw=await r.text(),doc=JSON.parse(raw);doc.coverage.records??=doc.coverage.recordCount;
   validateHistoryDocument(doc,{isin:storageId,mic,symbol:s.symbol});
   if(doc.instrument.currency!==s.currency)throw Error('CURRENCY_MISMATCH');
   const checked=tradedHistoryRows(doc.bars);
   const bars=checked.bars.filter(b=>b.date<='2026-11-27');
   const sha=hash(raw),path=outputDir+'/raw/'+sha+'.json.gz';
   await fs.writeFile(path,gzipSync(raw));
   rows.push({...row,status:bars.length?'COMPLETE_RETAINED_OBSERVATIONS':'NO_COMPLETE_RETAINED_TRADES',sourceUrl:url,sourceSha256:sha,rawRecords:doc.bars.length,completeDays:bars.length,firstDate:bars[0]?.date??null,lastDate:bars.at(-1)?.date??null,excluded:checked.excluded,conflicts:checked.conflicts.length,provider:doc.provider?.name??doc.provider?.id,path});
  }catch(error){rows.push({...row,status:'RETAINED_SOURCE_ERROR',error:error.message});}
  if(rows.length%50===0)console.log(market,rows.length+'/'+catalog.shares.length);
 });
 rows.sort((a,b)=>a.isin.localeCompare(b.isin));
 await fs.writeFile(outputDir+'/'+market+'-retained-coverage.json',JSON.stringify({observedAt:new Date().toISOString(),market,rows},null,2));
 console.log('finished',market,rows.length,rows.reduce((n,x)=>n+(x.completeDays??0),0),rows.filter(x=>x.status==='RETAINED_SOURCE_ERROR').length);
}
