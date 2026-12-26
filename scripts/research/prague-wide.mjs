import {preflight} from './business-rights.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

export function pragueSheet(date,packet,now,catalog,inventory,previous){
  if(!closedWindow('XPRA',now).includes(date)) throw Error('XPRA_WINDOW');
  return decode(date,packet,now,catalog,inventory,previous);
}

// Recheck a previously missed session against the workspace inventory.
export function replayPrague(date,packet,now){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>latestClosedSession('XPRA',now)||
    !sessionCalendar('XPRA',date).open) throw Error('XPRA_WINDOW');
  const raw=readFileSync('data/euronext-prague.json');
  const previous=JSON.parse(readFileSync('research/admission/2026-12-19/prague-window.json'));
  const result=decode(date,packet,now,JSON.parse(raw),createHash('sha256').update(raw).digest('hex'),previous);
  // Directory permissions do not cover the daily package.
  const {missing}=preflight('XPRA','PSE_PL',date);
  result.evidence.missingCollection=missing.collect;
  result.evidence.missingArchive=missing.archive;
  return result;
}

function decode(date,packet,now,catalog,inventory,previous){
  const {bytes,record}=packet;
  const source='https://ftp.pse.cz/results.ak/pl'+date.replaceAll('-','').slice(2)+'.zip';
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague',dateStyle:'short',timeStyle:'short'}).format(now);
  if(local<date+' 19:15') throw Error('XPRA_WINDOW');
  if(!Buffer.isBuffer(bytes)||bytes.length>4000000||!bytes.length||record?.market!=='XPRA'||
    record.source!==source||record.session!==date||record.inventory!==inventory||
    createHash('sha256').update(bytes).digest('hex')!==record.sha256) throw Error('XPRA_EVIDENCE');
  const prior=previous.sources.find(s=>s.session===date);
  if(prior&&(prior.sha256!==record.sha256||previous.inventorySha256!==inventory||prior.source!==source))
    throw Error('XPRA_CHANGED');
  let result;
  try{
    result=JSON.parse(execFileSync('python3',[fileURLToPath(new URL('./prague_daily.py',import.meta.url)),date,'--coverage',
      ...(packet.extension?[packet.extension]:[])],
      {input:bytes,stdio:['pipe','pipe','ignore'],timeout:20000}));
  }catch{throw Error('XPRA_PACKAGE');}
  if(result.sha256!==record.sha256||result.source!==source||result.session!==date||
     result.storedPairs!==0||result.modelInput!==false||result.publicationApproved!==false)
    throw Error('XPRA_CONTEXT');
  const review=catalog.shares.map(({mic,isin,symbol,segment,currency})=>{
    const status=result.listings[isin];
    if(mic!=='XPRA'||currency!=='CZK'||!symbol||!segment||!isValidIsin(isin)||!status)
      throw Error('XPRA_LINE');
    if(prior&&previous.listings.find(s=>s.isin===isin&&s.segment===segment)?.sessions[previous.sources.indexOf(prior)]!==status)
      throw Error('XPRA_REPLAY');
    return {market:mic,mic,isin,symbol,segment,unit:currency,date,status};
  });
  if(packet.extension&&!result.extension) throw Error('XPRA_EXTENSION');
  const linked=Object.values(result.extension?.segments??{}).reduce((n,s)=>n+s.lines-s.missingBoth,0);
  if(linked>result.outside.distinct) throw Error('XPRA_COVERAGE');
  return {review,unbound:result.outside.distinct-linked,evidence:{source,sha256:result.sha256,inventory,
    ...(result.extension?{extension:result.extension}:{}),outside:result.outside,priorMatched:Boolean(prior),collectionAuthorized:false,archiveWrite:false,
    modelInput:false,publicationApproved:false}};
}
