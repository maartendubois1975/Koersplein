import fs from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=process.cwd();
const [session,outputDir]=process.argv.slice(2);
const {validSessionDate}=await import('../../daily-session-view.mjs');
const {latestClosedSession}=await import('./trading-calendar.mjs');
if (!validSessionDate(session) || !outputDir?.startsWith('research/')) throw Error('Usage: node scripts/history/fetch-candidate-session-evidence.mjs YYYY-MM-DD research/OUTPUT');
await fs.mkdir(outputDir,{recursive:true});
const {decodeEuronextBody,parseEuronextHistoryRows,euronextQuoteSnapshot}=await import(root+'/scripts/history/providers/euronext-live.mjs');
const {mapConcurrent}=await import(root+'/scripts/cloudflare/europe-run-policy.mjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
for(const [mic,file] of [['XOSL','research/oslo/2026-11-28/candidate-companies.json'],['XMIL','research/milan/2026-11-26/approved-companies.json']]){
 if(session>latestClosedSession(mic,new Date()))throw Error('CANDIDATE_SESSION_NOT_CLOSED');
 const catalog=JSON.parse(await fs.readFile(root+'/'+file,'utf8')), results=[];
 await mapConcurrent(catalog.shares,6,async share=>{
  const key=share.isin+'-'+share.primaryMic,url='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+key;
  try {
   const [response,quote]=await Promise.all([
    fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8','X-Requested-With':'XMLHttpRequest'},body:new URLSearchParams({adjusted:'N',startdate:session,enddate:session,nbSession:'100000'}),signal:AbortSignal.timeout(25000)}),
    euronextQuoteSnapshot({...share,mic:share.primaryMic},AbortSignal.timeout(25000))
   ]);
   if(!response.ok)throw Error('HTTP_'+response.status);
   const raw=await response.text(),rows=parseEuronextHistoryRows(decodeEuronextBody(raw),{includePriceDefinitions:true});
   results.push({...share,mic:share.primaryMic,sourceUrl:url,raw,sourceSha256:sha(raw),quote,rows});
  }catch(e){results.push({...share,mic:share.primaryMic,error:e.message});}
  if(results.length%40===0)console.log(mic,results.length+'/'+catalog.shares.length);
 });
 results.sort((a,b)=>a.isin.localeCompare(b.isin));
 await fs.writeFile(outputDir+'/'+mic+'-official.json.gz',gzipSync(JSON.stringify({market:mic,session,observedAt:new Date().toISOString(),results})));
 console.log('finished',mic,results.length,'errors',results.filter(x=>x.error).length,'identity',results.filter(x=>x.quote?.identityMatch).length);
}
