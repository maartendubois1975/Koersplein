// Single-day products only. No cookies, redirects, disk writes or price output.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {preflight} from './business-rights.mjs';
import {replayPrague} from './prague-wide.mjs';
import {replayRegional} from './regional-wide.mjs';
import {forwardSessions} from './forward-sessions.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';

const venues={
  XWAR:['warsaw','www.gpw.pl'],
  XZAG:['zagreb','rest.zse.hr'],
  XLJU:['ljubljana','rest.ljse.si'],
  XPRA:['prague','ftp.pse.cz']
};
const hash=b=>createHash('sha256').update(b).digest('hex');
function plan(mic,date,now){
  if(!Object.hasOwn(venues,mic)||!validSessionDate(date)||date<'2026-12-21'||
     !sessionCalendar(mic,date).open)throw Error('DAY_SCOPE');
  const prague=mic==='XPRA';
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',dateStyle:'short',timeStyle:'short'});
  const pending=prague&&local.format(now)<date+' 19:15'?'WAIT_FOR_FILE':
    date>latestClosedSession(mic,now)?'WAIT_FOR_FINALIZATION':null;
  if(pending&&(!prague||date!==local.format(now).slice(0,10)))throw Error('DAY_SCOPE');
  const stamp=date.replaceAll('-','').slice(2);
  const product=prague?'PSE_PL':mic+':day',rights=preflight(mic,product,date);
  const source=rights.source.replace('{yymmdd}',stamp).replace('{date}',date).replace('{dd-mm-yyyy}',date.split('-').reverse().join('-'));
  const [city,host]=venues[mic],url=new URL(source);
  if(url.origin!=='https://'+host||url.username||url.password||url.hash||url.href!==source||
    (prague?source!=='https://ftp.pse.cz/results.ak/pl'+stamp+'.zip':!source.includes(mic==='XWAR'?date.split('-').reverse().join('-'):date)))throw Error('DAY_SOURCE');
  const inventory=hash(readFileSync('data/euronext-'+city+'.json'));
  return {pending,limit:prague?4000000:8000000,record:{market:mic,product,source,session:date,inventory},missing:rights.missing.archive};
}
export async function inspectResponse(mic,date,response,now){
  const {record,pending,limit}=plan(mic,date,now);
  if(pending)throw Error('DAY_PENDING');
  if(response.status!==200||response.redirected||response.url!==record.source||!response.body||
    Number(response.headers.get('content-length'))>limit)throw Error('DAY_RESPONSE');
  const chunks=[];
  let length=0;
  for await(const chunk of response.body){
    length+=chunk.byteLength;
    if(length>limit)throw Error('DAY_SIZE');
    chunks.push(Buffer.from(chunk));
  }
  const bytes=Buffer.concat(chunks);
  record.sha256=hash(bytes);
  const {review,unbound,evidence}=mic==='XPRA'?replayPrague(date,{bytes,record},now):replayRegional(mic,date,bytes,record,now);
  if(evidence.archiveWrite!==false||review.some(r=>r.date!==date||r.market!==mic))throw Error('DAY_CONTEXT');
  const counts=Object.fromEntries(Object.entries(Object.groupBy(review,r=>r.status)).map(([s,v])=>[s,v.length]));
  return {mic,date,status:'UNARCHIVED',counts,unbound,record,archiveWrite:false};
}
export async function downloadDay(mic,date){
  const {record,missing,pending}=plan(mic,date,new Date());
  if(pending)return {mic,date,status:pending};
  if(missing.length)return {mic,date,status:'RIGHTS_BLOCKED',missing};
  const response=await fetch(record.source,{redirect:'error',credentials:'omit',cache:'no-store',
    signal:AbortSignal.timeout(30000)});
  try{return await inspectResponse(mic,date,response,new Date());}
  finally{if(!response.bodyUsed)await response.body?.cancel();}
}
export async function checkDownloads(){
  const {markets}=await forwardSessions(new Date());
  const days=[];
  for(const mic of Object.keys(venues)){
    for(const {date,status} of markets[mic].sessions){
      if(status!=='NO_VERIFIED_ARCHIVE')continue;
      try{days.push(await downloadDay(mic,date));}
      catch{days.push({mic,date,status:'DAY_REJECTED'});}
    }
  }
  return {days,newPairs:0,archiveWrite:false,publicationApproved:false,modelInput:false};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const report=await checkDownloads();
    console.log(JSON.stringify(report));
    if(report.days.some(r=>r.status==='DAY_REJECTED'))process.exitCode=1;
  }catch{console.error('DAY_CHECK_FAILED');process.exitCode=1;}
}
