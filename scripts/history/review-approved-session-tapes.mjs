import fs from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { reviewedSessionClose } from '../../daily-session-view.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import { loadCompanyCatalog } from './company-register.mjs';
import { validateSnapshot, writeArchiveDocument } from '../cloudflare/archive-approved-session.mjs';
import { reviewTapeArchive } from './review-archive-zero-trade-tape.mjs';
const segments={XAMS:'AMS',XBRU:'BRU',XPAR:'PAR',XDUB:'DUB',XLIS:'LIS'};
const read=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
async function downloadTape(url,file){
 const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error('OFFICIAL_TAPE_HTTP_'+response.status);
 const raw=Buffer.from(await response.arrayBuffer());
 if(raw.length>150*1024*1024)throw Error('OFFICIAL_TAPE_TOO_LARGE');
 await fs.writeFile(file,raw,{flag:'wx',mode:0o600});
}
// Runs inside the existing archive job. No request unless a current, dated,
// zero-volume reference and the preceding session are already preserved.
// A missing/rolled/invalid tape affects only its own optional review.
export async function reviewApprovedSessionTapes({dataDir='data',now=new Date(),markets=Object.keys(segments),download=downloadTape,review=reviewTapeArchive}={}){
 const report={schemaVersion:1,scope:'BOUNDED_APPROVED_SESSION_TAPE_REVIEW',reviewedAt:now.toISOString(),markets:[]};
 const work=await fs.mkdtemp(join(tmpdir(),'kp-approved-tapes-'));
 try { for(const market of markets){
  if(!segments[market])throw Error('UNSUPPORTED_APPROVED_TAPE_MARKET');
  const session=latestClosedSession(market,now);
  try {
   const snapshot=await read(join(dataDir,'daily-sessions',market,session+'.json'));
   if(!snapshot)continue;
   validateSnapshot(snapshot,await loadCompanyCatalog(market),market);
   const targets=snapshot.results.filter(row=>row.status==='SESSION_UNVERIFIED'&&
     row.sourceClose?.kind==='OFFICIAL_REFERENCE'&&reviewedSessionClose({...row,date:session}));
   if(!targets.length)continue;
   let day=new Date(session+'T12:00:00Z'),previous;
   for(let i=0;i<10;i++){day.setUTCDate(day.getUTCDate()-1);const date=day.toISOString().slice(0,10);if(sessionCalendar(market,date).open){previous=date;break;}}
   if(!previous||!await read(join(dataDir,'daily-sessions',market,previous+'.json'))){report.markets.push({market,session,status:'PREVIOUS_ARCHIVE_MISSING',targets:targets.length,recovered:0});continue;}
   const zip=join(work,market+'.zip');
   await download('https://marketdata.euronext.com/data-reporting-service/trades-file/download/EQUITIES/PREVIOUS_TRADING_DAY/'+segments[market],zip);
   const result=await review({market,session,zip,apply:true,now,dataDir});
   report.markets.push({market,session,status:'REVIEWED',targets:targets.length,recovered:result.actions.length,
     blocked:result.blocked,archive:result.archive,
     tape:result.actions[0]?.after.evidence ? {zipSha256:result.actions[0].after.evidence.tapeZipSha256,csvSha256:result.actions[0].after.evidence.tapeCsvSha256}:null});
  }catch(error){report.markets.push({market,session,status:'REVIEW_UNAVAILABLE',recovered:0,reason:error.message});}
 }}finally{await fs.rm(work,{recursive:true,force:true});}
 if(report.markets.length)await writeArchiveDocument(join(dataDir,'session-tape-review-status.json'),report);
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 console.log(JSON.stringify(await reviewApprovedSessionTapes()));
}
