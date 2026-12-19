import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {segmentStatus,segmentReport} from './prague-segments.mjs';

const read=file=>JSON.parse(readFileSync(file));
const shares=read('data/euronext-prague.json').shares;
const statuses=['MISSING_ROW','CONFLICT','ZERO_VOLUME_REVIEW','TRADE_DATE_OR_COUNT_REVIEW',
  'MATCH_PENDING_ADMISSION','MISSING_PRICE'];

export function pragueWindow(days,now){
  const plan=segmentReport(now);
  if(days.length!==2) throw Error('XPRA_WINDOW');
  const hashes=new Set();
  for(const [i,day] of days.entries()){
    const date=plan.unverifiedSessions[i];
    const suffix=date.replaceAll('-','').slice(2);
    const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',dateStyle:'short',
      timeStyle:'short'}).format(now);
    if(day.session!==date||local<date+' 19:15'||day.source!=='https://ftp.pse.cz/results.ak/pl'+suffix+'.zip'||
      !/^[a-f0-9]{64}$/.test(day.sha256)||hashes.has(day.sha256)||
      Object.keys(day.listings).length!==shares.length||
      !shares.every(s=>statuses.includes(day.listings[s.isin]))) throw Error('XPRA_SCOPE');
    hashes.add(day.sha256);
  }
  return {mic:'XPRA',inventorySha256:plan.inventorySha256,storedPairs:0,admitted:0,
    publicationApproved:false,modelInput:false,sources:days.map(({session,source,sha256})=>({session,source,sha256})),
    listings:shares.map(s=>({isin:s.isin,segment:s.segment,checks:segmentStatus(s),
      sessions:days.map(d=>d.listings[s.isin])}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(pragueWindow(process.argv.slice(2).map(read),new Date()),null,2));
