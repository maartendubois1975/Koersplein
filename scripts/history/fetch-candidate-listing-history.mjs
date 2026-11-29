import fs from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {decodeEuronextBody,parseEuronextHistoryRows,euronextQuoteSnapshot} from './providers/euronext-live.mjs';
import {mapConcurrent} from '../cloudflare/europe-run-policy.mjs';
const root=process.cwd();
const [startDate,endDate,outputDir]=process.argv.slice(2);
const {validSessionDate}=await import('../../daily-session-view.mjs');
const {latestClosedSession}=await import('./trading-calendar.mjs');
if (!validSessionDate(startDate)||!validSessionDate(endDate)||startDate>endDate||!outputDir?.startsWith('research/')) throw Error('Usage: node scripts/history/fetch-candidate-listing-history.mjs START END research/OUTPUT');
const items=[];
for(const [market,name,file] of [['XOSL','oslo','research/oslo/2026-11-28/candidate-companies.json'],['XMIL','milan','research/milan/2026-11-26/approved-companies.json']]){
 const coverage=JSON.parse(await fs.readFile(root+'/research/connection/2026-11-29/'+name+'/retained-coverage.json'));
 const catalog=JSON.parse(await fs.readFile(root+'/'+file));
 for(const row of coverage.rows.filter(x=>!x.completeDays)){const s=catalog.shares.find(x=>x.isin===row.isin);items.push({...s,market,mic:s.primaryMic});}
}
await fs.mkdir(outputDir,{recursive:true});
await mapConcurrent(items,4,async s=>{
 if(endDate>latestClosedSession(s.mic,new Date()))throw Error('SOURCE_SESSION_NOT_CLOSED');
 const url='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+s.isin+'-'+s.mic;
 try{
 const [r,quote]=await Promise.all([fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','X-Requested-With':'XMLHttpRequest'},body:new URLSearchParams({adjusted:'N',startdate:startDate,enddate:endDate,nbSession:'100000'}),signal:AbortSignal.timeout(30000)}),euronextQuoteSnapshot(s,AbortSignal.timeout(30000),{retainRaw:true})]);
 if(!r.ok)throw Error('HTTP_'+r.status);
 const raw=await r.text(),rows=parseEuronextHistoryRows(decodeEuronextBody(raw));
 const result={instrument:s,sourceUrl:url,sourceSha256:createHash('sha256').update(raw).digest('hex'),raw,quote,rows,startDate,endDate,adjusted:'N',observedAt:new Date().toISOString()};
 await fs.writeFile(outputDir+'/'+s.isin+'-'+s.mic+'.json.gz',gzipSync(JSON.stringify(result)));
 console.log(s.symbol,s.mic,rows.length,rows[0]?.date,rows.at(-1)?.date,quote.identityMatch);
 }catch(e){console.log(s.symbol,s.mic,'ERROR',e.message)}
});
