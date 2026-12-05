import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { validateHistoryDocument, mergeChartHistoryBars } from '../../chart.js';
import { listingIdentity, validSessionDate } from '../../daily-session-view.mjs';
import { approvedCompanyUniverse } from './company-register.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import { inspectDailyBarIntegrity } from '../cloudflare/europe-run-policy.mjs';
import { archiveApprovedSessions, validateSnapshot, writeArchiveDocument } from '../cloudflare/archive-approved-session.mjs';
const hash=value=>createHash('sha256').update(Buffer.isBuffer(value)||typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const digest=/^[a-f0-9]{64}$/;
const optional=async file=>{try{return await fs.readFile(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}};

// A fresh source comparison can confirm the basis of an existing observation.
// This route never imports an extra price, changes a history file or replaces
// an existing session. Every price must already exist byte-for-byte in GitHub.
export async function planRetainedSessions(review,{dataDir='data',now=new Date(),loadUniverse=approvedCompanyUniverse}={}){
 if(review?.schemaVersion!==1||review.scope!=='EXACT_RETAINED_PRICE_BASIS_CONFIRMATION'||
    review.publicationScope!=='EXISTING_RETAINED_OBSERVATIONS_ONLY'||!Array.isArray(review.results)||
    !Number.isFinite(Date.parse(review.reviewedAt))||new Date(review.reviewedAt)>now)throw Error('RECONSTRUCTION_REVIEW_INVALID');
 const catalogs=await loadUniverse(),groups=new Map(),inputs=new Map(),seen=new Set();
 for(const row of review.results){
  if(row.error||!row.matches?.length)continue;
  const catalog=catalogs.find(c=>c.mic===row.market);
  if(!catalog)throw Error('RECONSTRUCTION_MARKET_NOT_APPROVED');
  const share=catalog.shares.find(s=>listingIdentity(s,row.market,row.matches[0].date).storageKey===row.storageKey);
  if(!share)throw Error('RECONSTRUCTION_LISTING_NOT_APPROVED');
  const currency=share.currency||catalog.currency||'EUR';
  if(row.currency!==currency||row.quote?.identityMatch!==true||row.quote.currency!==currency||
     !digest.test(row.sourceSha256??'')||!digest.test(row.quote.sourceSha256??'')||
     row.request?.adjusted!=='N'||!validSessionDate(row.request.startDate)||!validSessionDate(row.request.endDate)||
     row.request.startDate>row.request.endDate||new Date(row.retrievedAt)>now||!Number.isFinite(Date.parse(row.retrievedAt))||
     row.sourceUrl!=='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+row.isin+'-'+row.mic||
     row.quote.sourceUrl!=='https://live.euronext.com/en/ajax/getDetailedQuote/'+row.isin+'-'+row.mic||
     row.file!=='history/'+row.storageKey+'.json'&&row.file!=='data/history/'+row.storageKey+'.json')throw Error('RECONSTRUCTION_SOURCE_PROOF_INVALID');
  const file='history/'+row.storageKey+'.json',raw=await fs.readFile(join(dataDir,file));
  if(hash(raw)!==row.retainedFileSha256)throw Error('RECONSTRUCTION_HISTORY_CHANGED');
  inputs.set(file,hash(raw));const doc=JSON.parse(raw);
  if(doc.instrument.currency!==currency)throw Error('RECONSTRUCTION_CURRENCY_MISMATCH');
  for(const match of row.matches){
   const date=match.date,id=listingIdentity(share,row.market,date),key=row.market+'/'+date;
   if(id.isin!==row.isin||id.symbol!==row.symbol||id.mic!==row.mic||id.storageKey!==row.storageKey||
      !validSessionDate(date)||date<row.request.startDate||date>row.request.endDate||
      date>latestClosedSession(row.market,now)||!sessionCalendar(row.market,date).open||
      share.listingEnd&&date>=share.listingEnd.effectiveDate)throw Error('RECONSTRUCTION_SESSION_IDENTITY');
   if(seen.has(key+'/'+id.storageKey))throw Error('RECONSTRUCTION_DUPLICATE_OBSERVATION');
   seen.add(key+'/'+id.storageKey);
   const stored=validateHistoryDocument(doc,id).find(b=>b.date===date);
   if(!stored||!isDeepStrictEqual(stored,match.retainedBar)||hash(stored)!==match.barSha256||
      match.officialBar?.date!==date||inspectDailyBarIntegrity({bars:[stored]},{startDate:date,endDate:date}).bars.length!==1)throw Error('RECONSTRUCTION_STORED_BAR_MISMATCH');
   mergeChartHistoryBars([stored],[match.officialBar]);
   if(!groups.has(key))groups.set(key,{market:row.market,session:date,catalog,rows:new Map()});
   const {storageKey,...identity}=id;
   groups.get(key).rows.set(id.isin,{...identity,status:'TRADED',bar:stored,provider:'retained-approved-history',sourceUrl:row.sourceUrl,
     evidence:{scope:'RETAINED_OBSERVATION_CONFIRMED_UNADJUSTED',knownAt:review.reviewedAt,priceBasis:'UNADJUSTED',
       retainedFile:file,retainedFileSha256:hash(raw),barSha256:match.barSha256,sourceSha256:row.sourceSha256,
       quoteSha256:row.quote.sourceSha256,retrievedAt:row.retrievedAt,verificationReviewSha256:hash(review)}});
  }
 }
 const sessions=[];
 for(const group of [...groups.values()].sort((a,b)=>(a.market+a.session).localeCompare(b.market+b.session))){
  const {market,session,catalog,rows}=group,file='daily-sessions/'+market+'/'+session+'.json';
  const saved=await optional(join(dataDir,file));
  if(saved){
   const existing=validateSnapshot(JSON.parse(saved),catalog,market);
   for(const [isin,expected] of rows){
    const present=existing.results.find(row=>row.isin===isin);
    if(present?.status!=='TRADED'||!isDeepStrictEqual(present.bar,expected.bar))throw Error('RECONSTRUCTION_EXISTING_SESSION_CONFLICT');
   }
   continue;
  }
  const results=catalog.shares.map(share=>{
   const {storageKey,...id}=listingIdentity(share,market,session);
   if(rows.has(id.isin))return rows.get(id.isin);
   if(share.listingEnd&&session>=share.listingEnd.effectiveDate)return {...id,status:'NOT_LISTED',bar:null,evidence:{date:session,...share.listingEnd,verification:'OFFICIAL_DELISTING'}};
   return {...id,status:'SESSION_UNVERIFIED',bar:null,reasonCode:'RETAINED_SESSION_EVIDENCE_MISSING'};
  }).sort((a,b)=>a.isin.localeCompare(b.isin));
  const counts={};for(const row of results)counts[row.status]=(counts[row.status]??0)+1;
  const snapshot={market,session,calendar:sessionCalendar(market,session),counts,readOnly:true,generatedAt:review.reviewedAt,
    reconstruction:{scope:'EXISTING_RETAINED_OBSERVATIONS_ONLY',verificationReviewSha256:hash(review),networkRequests:0},results};
  validateSnapshot(snapshot,catalog,market);sessions.push({file,snapshot});
 }
 const core={schemaVersion:1,scope:'RETAINED_SESSION_RECONSTRUCTION',reviewSha256:hash(review),reviewedAt:review.reviewedAt,
   inputs:[...inputs].sort().map(([file,sha256])=>({file,sha256})),sessions};
 return {...core,planHash:hash(core)};
}
export async function applyRetainedSessions(plan,review,{dataDir='data',now=new Date(),loadUniverse=approvedCompanyUniverse}={}){
 const {planHash,...core}=plan;
 if(planHash!==hash(core)||plan.scope!=='RETAINED_SESSION_RECONSTRUCTION'||plan.reviewSha256!==hash(review))throw Error('RECONSTRUCTION_PLAN_CHANGED');
 // Re-plan before acquiring the writer and again inside it; this also supports
 // a repeat/partial replay without replacing already-preserved evidence.
 const current=await planRetainedSessions(review,{dataDir,now,loadUniverse});
 const intended=new Map(plan.sessions.map(s=>[s.file,hash(s.snapshot)]));
 if(current.sessions.some(s=>intended.get(s.file)!==hash(s.snapshot)))throw Error('RECONSTRUCTION_PLAN_CHANGED');
 const temporary=await fs.mkdtemp(join(tmpdir(),'kp-retained-sessions-'));
 try {
  for(const s of current.sessions)await writeArchiveDocument(join(temporary,s.snapshot.market,s.snapshot.session+'.json'),s.snapshot);
  const catalogs=await loadUniverse();
  const report=await archiveApprovedSessions({dataDir,inputDir:temporary,markets:[...new Set(current.sessions.map(s=>s.snapshot.market))],
    replaySessions:current.sessions.map(s=>({market:s.snapshot.market,session:s.snapshot.session})),reviewedSessionReplay:true,now,
    loadCatalog:async mic=>catalogs.find(c=>c.mic===mic),beforeArchive:async()=>{
      const checked=await planRetainedSessions(review,{dataDir,now,loadUniverse});if(checked.planHash!==current.planHash)throw Error('RECONSTRUCTION_INPUT_CHANGED');
    }});
  return {schemaVersion:1,scope:'RETAINED_SESSION_RECONSTRUCTION',planHash,status:report.errors.length?'PARTIAL_REVIEW_REQUIRED':current.sessions.length?'RECONSTRUCTED':'ALREADY_PRESERVED',networkRequests:0,
    restoredTradeObservations:current.sessions.reduce((n,s)=>n+(s.snapshot.counts.TRADED??0),0),...report};
 }finally{await fs.rm(temporary,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [file,flag]=process.argv.slice(2);if(!file||flag&&flag!=='--apply')throw Error('Usage: reconstruct-retained-sessions.mjs REVIEW.json [--apply]');
 const review=JSON.parse(await fs.readFile(file,'utf8')),plan=await planRetainedSessions(review);
 console.log(JSON.stringify(flag?await applyRetainedSessions(plan,review):{planHash:plan.planHash,sessions:plan.sessions.map(s=>({market:s.snapshot.market,session:s.snapshot.session,counts:s.snapshot.counts}))}));
}
