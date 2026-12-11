import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {latestClosedSession,sessionCalendar} from './trading-calendar.mjs';
import {checkedHistoricalArchive} from './candidate-historical-archive.mjs';
import {checkedForwardArchive} from './candidate-forward-archive.mjs';
import {publicCandidateReview} from './archive-candidate-session-reviews.mjs';
import {checkedCandidateOpeningReferences} from './candidate-opening-reference.mjs';
import {candidateRetirements,loadCandidateListingBoundaries} from './candidate-listing-history.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=async p=>{try{return await fs.readFile(p,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}};
export async function candidateRecentCoverage({catalog,catalogSha256,root='.',now=new Date(),size=14}){
 if(!['XMIL','XOSL'].includes(catalog.mic)||!Number.isInteger(size)||size<1||size>60)throw Error('CANDIDATE_RECENT_SCOPE');
 const market=catalog.mic,through=latestClosedSession(market,now),dates=[];let d=new Date(through+'T12:00:00Z');
 while(dates.length<size){const day=d.toISOString().slice(0,10);if(sessionCalendar(market,day).open)dates.unshift(day);d.setUTCDate(d.getUTCDate()-1);}
 const config=JSON.parse(await fs.readFile(join(root,'data/candidate-history-review-sources.json'))),spec=config.markets?.[market];
 if(config.scope!=='CANDIDATE_HISTORY_REVIEW_SOURCE_BINDINGS'||config.publicationApproved!==false||spec?.file!==`research/admission/historical-backfill/2026-11-13--2026-12-02/${market}.json`)throw Error('CANDIDATE_RECENT_HISTORY_SPEC');
 const historicalRaw=await fs.readFile(join(root,spec.file));if(hash(historicalRaw)!==spec.sha256)throw Error('CANDIDATE_RECENT_HISTORY_CHANGED');
 const historical=JSON.parse(historicalRaw);checkedHistoricalArchive(historical);if(historical.catalogSha256!==catalogSha256)throw Error('CANDIDATE_RECENT_CATALOG_CHANGED');
 const boundaries=await loadCandidateListingBoundaries(root),retirements=await candidateRetirements(catalog,root),days=[],repairs=[],volumeReviews=[];
 const applicable=date=>catalog.shares.filter(s=>!boundaries.events.some(e=>e.isin===s.isin&&e.mic===s.primaryMic&&date<e.startDate)&&!retirements.some(event=>date>=event.effectiveDate&&s.isin===event.isin&&s.primaryMic===event.mic));
 for(const date of dates){
  const active=applicable(date),old=historical.coverage.find(r=>r.date===date);
  if(old){
   if(old.rows!==catalog.shares.length||Object.values(old.counts).reduce((a,b)=>a+b,0)!==old.rows||old.pairs>active.length||old.pairs<(old.counts.EXCHANGE_REPORTED_OHLC??0)||old.rows-(old.counts.OUTSIDE_VERIFIED_LISTING??0)!==active.length)throw Error('CANDIDATE_RECENT_HISTORY_COUNTS');
   const pending=historical.unresolved.filter(r=>r.date===date);if(pending.length!==active.length-old.pairs)throw Error('CANDIDATE_RECENT_HISTORY_GAPS');
   for(const r of pending){const s=active.find(s=>s.isin===r.isin&&s.primaryMic===r.mic);if(!s||s.symbol!==r.symbol)throw Error('CANDIDATE_RECENT_HISTORY_IDENTITY');repairs.push({...r,reason:r.missingOpening?'OPENING_EVIDENCE_REQUIRED':'CLOSING_EVIDENCE_REQUIRED'});}
   days.push({date,archived:true,applicable:active.length,completePairs:old.pairs,traded:old.counts.EXCHANGE_REPORTED_OHLC??0,referencePairs:old.pairs-(old.counts.EXCHANGE_REPORTED_OHLC??0),confirmedPricePairs:0,notListed:catalog.shares.length-active.length,complete:old.pairs===active.length,source:'REVIEWED_HISTORICAL_ARCHIVE'});continue;
  }
  const path=join(root,'research/admission/daily',date,market),baseRaw=await read(path+'.json');
  if(!baseRaw){for(const s of active)repairs.push({date,isin:s.isin,mic:s.primaryMic,symbol:s.symbol,reason:'SESSION_ARCHIVE_MISSING'});days.push({date,archived:false,applicable:active.length,completePairs:0,traded:0,referencePairs:0,confirmedPricePairs:0,notListed:catalog.shares.length-active.length,complete:false,source:'MISSING'});continue;}
  const base=JSON.parse(baseRaw),review=publicCandidateReview({...base.review,catalogSha256:base.catalogSha256},catalog,date,catalogSha256);
  if(base.market!==market||base.session!==date||review.status!=='REVIEWED')throw Error('CANDIDATE_RECENT_DAILY_CONTEXT');
  checkedForwardArchive(base.forwardArchive,market,date,catalogSha256);
  const references=new Set((review.openingReferenceListings??[]).map(r=>r.mic+':'+r.isin));
  const openingRaw=await read(path+'-opening-references.json');if(openingRaw){const opening=JSON.parse(openingRaw);checkedCandidateOpeningReferences(opening,{catalog,baseRaw,catalogSha256});for(const r of opening.listings)references.add(r.mic+':'+r.isin);}
  const confirmed=new Set(),priceRaw=await read(path+'-price-confirmations.json');
  if(priceRaw){const p=JSON.parse(priceRaw);if(p.scope!=='CANDIDATE_CONFIRMED_PRICES_VOLUME_UNVERIFIED'||p.market!==market||p.session!==date||p.publicationApproved!==false||p.catalogSha256!==catalogSha256||p.provenance?.tapeCsvSha256!==review.provenance.tapeCsvSha256||!Array.isArray(p.listings))throw Error('CANDIDATE_RECENT_PRICE_CONTEXT');
   for(const r of p.listings){if(confirmed.has(r.mic+':'+r.isin)||!review.unresolved.some(s=>s.isin===r.isin&&s.mic===r.mic&&s.symbol===r.symbol)||!active.some(s=>s.isin===r.isin&&s.primaryMic===r.mic)||!/^[a-f0-9]{64}$/.test(r.sourceSha256??''))throw Error('CANDIDATE_RECENT_PRICE_IDENTITY');confirmed.add(r.mic+':'+r.isin);}
   checkedForwardArchive(p.forwardArchive,market,date,catalogSha256);
  }
  let outside=0;
  const isRetiredListing=(isin,mic)=>retirements.some(event=>date>=event.effectiveDate&&isin===event.isin&&mic===event.mic);
  for(const {isin,mic,symbol} of review.noTradeListings??[]){
   const identity=mic+':'+isin;
   if(market==='XOSL'&&isRetiredListing(isin,mic)){
    references.delete(identity);
    outside++;
   }else if(!references.has(identity))repairs.push({date,isin,mic,symbol,reason:'OPENING_REFERENCE_REQUIRED'});
  }
  for(const {isin,mic,symbol,reasonCode} of review.unresolved){
   const delistedArchiveRow=market==='XOSL'&&reasonCode==='CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED'&&
     !review.tradeConflicts.some(row=>row.isin===isin&&row.mic===mic)&&
     !review.otherSessionNotices.some(row=>row.isin===isin&&row.mic===mic);
   if((reasonCode==='CANDIDATE_LISTING_RETIRED'||delistedArchiveRow)&&isRetiredListing(isin,mic)){
    outside++;
    continue;
   }
   const identity=mic+':'+isin;
   if(reasonCode==='CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED'){
    if(!active.some(share=>share.isin===isin&&share.primaryMic===mic))throw Error('CANDIDATE_RECENT_PRICE_IDENTITY');
    confirmed.add(identity);
   }
   if(confirmed.has(identity))volumeReviews.push({date,isin,mic,symbol,reason:'VOLUME_EVIDENCE_REQUIRED'});
   else repairs.push({date,isin,mic,symbol,reason:'SESSION_PRICE_EVIDENCE_REQUIRED',sourceReason:reasonCode});
  }
  if(outside!==catalog.shares.length-active.length)throw Error('CANDIDATE_RECENT_LISTING_BOUNDARY');
  const completePairs=review.counts.TRADED+references.size+confirmed.size;
  if(completePairs>active.length)throw Error('CANDIDATE_RECENT_DOUBLE_COUNT');
  days.push({date,archived:true,applicable:active.length,completePairs,traded:review.counts.TRADED,referencePairs:references.size,confirmedPricePairs:confirmed.size,notListed:outside,complete:completePairs===active.length,source:'REVIEWED_FORWARD_ARCHIVE'});
 }
 const result={scope:'CANDIDATE_PRICE_DISPLAY_COVERAGE_ONLY',publicationApproved:false,targetSessions:size,assessedSessions:dates.length,from:dates[0],through,
  archivedSessions:days.filter(d=>d.archived).length,completeSessions:days.filter(d=>d.complete).length,completePairs:days.reduce((n,d)=>n+d.completePairs,0),referencePairs:days.reduce((n,d)=>n+d.referencePairs,0),confirmedPricePairs:days.reduce((n,d)=>n+d.confirmedPricePairs,0),applicablePairs:days.reduce((n,d)=>n+d.applicable,0),days,repairs,volumeReviews};
 if(result.completePairs+repairs.length!==result.applicablePairs||new Set(repairs.map(r=>r.date+'|'+r.mic+'|'+r.isin)).size!==repairs.length)throw Error('CANDIDATE_RECENT_COVERAGE_TOTALS');
 return result;
}
