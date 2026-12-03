import fs from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadCompanyCatalog,companyContracts} from '../history/company-register.mjs';
import {dailyRow,listingIdentity,previousConfirmedBar,validSessionDate} from '../../daily-session-view.mjs';
import {withArchiveWriter} from '../history/archive-writer-lock.mjs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {sameSourcePrice} from '../../chart.js';
import {isTradedOhlcvBar} from './europe-run-policy.mjs';

const readOptional=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;return null}};
const write=async(file,value)=>{await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.tmp';await fs.writeFile(tmp,JSON.stringify(value,null,2)+'\n');await fs.rename(tmp,file);};
export const writeArchiveDocument=write;
// Share the chart's proven float32 representation check; never round a real
// price difference and never tolerate a volume difference. Old bytes stay put.
const sameObservation=(a,b)=>['open','high','low','close'].every(key=>sameSourcePrice(a[key],b[key]))&&a.volume===b.volume;
export function appendHistoryDocument(doc,identity,currency,incoming,{provider}={}){
 if(doc&&(doc.instrument?.isin!==identity.isin||doc.instrument.mic!==identity.mic||doc.instrument.symbol!==identity.symbol||doc.instrument.currency!==currency||!Array.isArray(doc.bars)))throw Error('Stored history identity mismatch '+identity.storageKey);
 const bars=doc?[...doc.bars]:[],conflicts=[];let added=0;
 const dates=new Map(bars.map(bar=>[bar.date,bar]));
 for(const bar of incoming){
  if(!isTradedOhlcvBar(bar))throw Error('INVALID_INCOMING_HISTORY_BAR');
  const old=dates.get(bar.date);
  if(old){if(!sameObservation(old,bar))conflicts.push(bar.date);continue;}
  bars.push(bar);dates.set(bar.date,bar);added++;
 }
 if(!bars.length)throw Error('NO_HISTORY_OBSERVATIONS');
 bars.sort((a,b)=>a.date.localeCompare(b.date));
 return {added,conflicts,document:{...(doc||{}),schemaVersion:1,
  instrument:doc?.instrument||{isin:identity.isin,mic:identity.mic,symbol:identity.symbol,name:identity.name,currency},
  provider:doc?.provider||provider||{name:'approved-daily-session',role:'verified-session-source',metadata:{backfillComplete:false}},
  coverage:{...(doc?.coverage||{}),firstDate:bars[0].date,lastDate:bars.at(-1).date,recordCount:bars.length,records:bars.length},bars}};
}
export function validateSnapshot(snapshot,catalog,market){
 if(snapshot?.market!==market||!validSessionDate(snapshot.session)||snapshot.results?.length!==catalog.shares.length||new Set(snapshot.results.map(r=>r.isin)).size!==catalog.shares.length)throw Error('Session register mismatch '+market);
 const rows=new Map(snapshot.results.map(r=>[r.isin,r]));
 for(const share of catalog.shares){
  const id=listingIdentity(share,market,snapshot.session),row=rows.get(id.isin);
  if(!row||row.symbol!==id.symbol||row.mic!==id.mic)throw Error('Session identity mismatch '+share.isin);
  const delisted=Boolean(share.listingEnd&&snapshot.session>=share.listingEnd.effectiveDate);
  if((row.status==='NOT_LISTED')!==delisted)throw Error('Invalid listing lifecycle '+share.isin);
  if(row.status==='TRADED'?!dailyRow(snapshot,share,market):!['SESSION_UNVERIFIED','NO_TRADES','MARKET_CLOSED','NOT_LISTED'].includes(row.status)||row.bar!==null)throw Error('Invalid session evidence '+share.isin);
  if(delisted&&(row.evidence?.date!==snapshot.session||row.evidence.verification!=='OFFICIAL_DELISTING'||row.evidence.sourceUrl!==share.listingEnd.sourceUrl||
     row.evidence.effectiveDate!==share.listingEnd.effectiveDate||row.evidence.lastTradingDate!==share.listingEnd.lastTradingDate))throw Error('Missing delisting evidence '+share.isin);
 }
 return snapshot;
}
export async function archiveApprovedSessions(options={}){
 return withArchiveWriter(options.dataDir??'data',async()=>{
  await options.beforeArchive?.();
  return archiveSessions(options);
 });
}
async function archiveSessions({inputDir='research/output',dataDir='data',markets=Object.keys(companyContracts),loadCatalog=loadCompanyCatalog,replaySessions,reviewedSessionReplay=false,beforeArchive,now=new Date()}={}){
 const report={markets:[],errors:[],conflicts:[]};
 if(reviewedSessionReplay&&(!replaySessions||typeof beforeArchive!=='function'))throw Error('REVIEWED_SESSION_GATE_REQUIRED');
 if(replaySessions&&replaySessions.some(row=>!markets.includes(row.market)||!validSessionDate(row.session)))throw Error('INVALID_ARCHIVE_REPLAY');
 for(const {market,session} of replaySessions??markets.map(market=>({market}))){
  try{
   const incoming=await readOptional(session?path.join(inputDir,market,session+'.json'):path.join(inputDir,'daily-session-'+market+'.json'));
   if(!incoming){report.errors.push({market,error:'SESSION_ARTIFACT_MISSING'});continue;}
   if(session&&incoming.session!==session)throw Error('ARCHIVE_REPLAY_SESSION_MISMATCH');
   if(session&&(!sessionCalendar(market,session).open||session>latestClosedSession(market,now)))throw Error('ARCHIVE_REPLAY_SESSION_NOT_CLOSED');
   const catalog=await loadCatalog(market);const snap=validateSnapshot(incoming,catalog,market);
   const archivePath=path.join(dataDir,'daily-sessions',market,snap.session+'.json');
   const prior=await readOptional(archivePath);
   const savedPrior=prior && structuredClone(prior);
   if(prior){
    // Only an unverified predecessor row may migrate. Its entire evidence stays
    // in the saved snapshot; a proved old-identity price can never be migrated.
    const retired=[...(prior.retiredIdentityEvidence||[])];
    prior.results=prior.results.map(row=>{
      const share=catalog.shares.find(s=>s.isin===row.isin),current=share&&listingIdentity(share,market,snap.session);
      if(current&&current.isin!==row.isin&&row.status==='SESSION_UNVERIFIED'&&row.reasonCode==='IDENTITY_CHANGED'&&row.successorIsin===current.isin){retired.push(row);return {...current,status:'SESSION_UNVERIFIED',bar:null,reasonCode:'PREDECESSOR_IDENTITY_UNVERIFIED'};}
      return row;
    });
    if(retired.length)snap.retiredIdentityEvidence=retired;
    validateSnapshot(prior,catalog,market);
    const current=new Map(snap.results.map(r=>[r.isin,r]));
    for(const old of prior.results)if(['TRADED','NO_TRADES','MARKET_CLOSED','NOT_LISTED'].includes(old.status)){
     const next=current.get(old.isin);
     if(old.status!=='TRADED'&&next.status==='TRADED')report.conflicts.push({market,isin:old.isin,date:snap.session,code:'SESSION_STATUS_CONFLICT_PRESERVED',priorStatus:old.status,incomingStatus:next.status,incomingBar:next.bar});
     if(old.status==='TRADED'&&next.status==='TRADED'&&!sameObservation(next.bar,old.bar))report.conflicts.push({market,isin:old.isin,date:snap.session,code:'SESSION_CONFLICT_PRESERVED'});
     current.set(old.isin,old);
    }
    for(const old of prior.results){
     const next=current.get(old.isin);
     if(old.sourceClose&&next.status==='SESSION_UNVERIFIED'&&!next.sourceClose)current.set(old.isin,{...next,sourceClose:old.sourceClose});
    }
    snap.results=[...current.values()].sort((a,b)=>a.isin.localeCompare(b.isin));
   }
   if(snap.results.every(row=>row.status==='SESSION_UNVERIFIED'))throw Error('NO_CONFIRMED_SESSION_EVIDENCE');
   // One exchange-scoped history document format; old remote/local archives are read-only compatibility sources.
   // Keep every existing raw bar, including old defects; never replace a same-date stored observation.
   const historyWrites=[];
   for(const share of catalog.shares){
    const bar=dailyRow(snap,share,market);if(!bar)continue;
    const identity=listingIdentity(share,market,snap.session),file=path.join(dataDir,'history',identity.storageKey+'.json');
    const doc=await readOptional(file);
    const prepared=appendHistoryDocument(doc,identity,share.currency||catalog.currency||'EUR',[bar]);
    if(prepared.conflicts.length){
      report.conflicts.push({market,isin:share.isin,date:bar.date,code:'HISTORY_CONFLICT_PRESERVED'});
      if(!prior?.results.some(r=>r.isin===identity.isin&&r.status==='TRADED')){const row=snap.results.find(r=>r.isin===identity.isin);row.status='SESSION_UNVERIFIED';row.bar=null;row.error='Stored history conflicts with session; raw history retained';}
    }
    const updated=prepared.document;
    if(!isDeepStrictEqual(doc,updated))historyWrites.push([file,updated]);
   }
   if(snap.results.every(row=>row.status==='SESSION_UNVERIFIED'))throw Error('NO_CONFIRMED_SESSION_EVIDENCE');
   const results=new Map(snap.results.map(row=>[row.isin,row]));
   for(const share of catalog.shares){
    const id=listingIdentity(share,market,snap.session),row=results.get(id.isin);
    delete row.lastConfirmedBar;
    if(row.status==='TRADED'||row.status==='NOT_LISTED')continue;
    const doc=await readOptional(path.join(dataDir,'history',id.storageKey+'.json'));
    if(doc?.instrument?.isin!==id.isin||doc.instrument.mic!==id.mic||doc.instrument.symbol!==id.symbol||!Array.isArray(doc.bars))continue;
    for(const bar of doc.bars){
     if(previousConfirmedBar({lastConfirmedBar:bar,date:snap.session})&&(!row.lastConfirmedBar||bar.date>row.lastConfirmedBar.date))row.lastConfirmedBar=bar;
    }
   }
   // Validate all identities before persisting this market; another market's failure cannot prevent this commit.
   for(const [file,doc] of historyWrites)await write(file,doc);
   snap.counts={};for(const row of snap.results)snap.counts[row.status]=(snap.counts[row.status]||0)+1;
   const conflicts=[...(savedPrior?.archiveConflicts||[]),...report.conflicts.filter(x=>x.market===market)];
   snap.archiveConflicts=[...new Map(conflicts.map(conflict=>[JSON.stringify(conflict),conflict])).values()];
   if(savedPrior&&isDeepStrictEqual(savedPrior,{...snap,generatedAt:savedPrior.generatedAt}))snap.generatedAt=savedPrior.generatedAt;
   // A repair reads retained session evidence; it may append missing candles,
   // but never rewrites that evidence or changes the published session pointer.
   if(!replaySessions||reviewedSessionReplay){
    if(!isDeepStrictEqual(savedPrior,snap))await write(archivePath,snap);
    const latestPath=path.join(dataDir,'daily-session-'+market+'.json');const latest=await readOptional(latestPath);
    if((!latest||latest.session<=snap.session)&&!isDeepStrictEqual(latest,snap))await write(latestPath,snap);
   }
   report.markets.push({market,session:snap.session,counts:snap.counts,historyDocuments:historyWrites.length});
  }catch(error){report.errors.push({market,error:error.message});}
 }
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await archiveApprovedSessions();await fs.mkdir('research/output',{recursive:true});await write('research/output/approved-session-archive-report.json',report);console.log(JSON.stringify(report));if(!report.markets.length)process.exitCode=1;
}
