import {checkGrowth,parentMarkets} from './adriatic-growth.mjs';
import {replayPrague} from './prague-wide.mjs';
import {growthReplay} from './athens-growth-replay.mjs';
import {checkedForwardArchive} from '../history/candidate-forward-archive.mjs';
import {candidateReviewContext,publicCandidateReview} from '../history/archive-candidate-session-reviews.mjs';
import {replayBaltic} from './baltic-wide.mjs';
import {replayNordic} from './nordic-wide.mjs';
// Recompute from the checked archives. A supplied sheet never clears a gap.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {europeWindow} from './europe-session-window.mjs';
import {reconcile} from './europe-pair-check.mjs';
import {replayRegional} from './regional-wide.mjs';
import {readWideInputs} from './market-wide-sessions.mjs';
import {remainingSessions} from './december-window.mjs';

const start='2026-12-21';
function optional(path){
  try{return JSON.parse(readFileSync(path,'utf8'));}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
}
export function dueDates(window){
  const dates=[],unknown=[];
  if(!window.dates)return {dates,unknown,blocked:true};
  const latest=window.dates.at(-1);
  for(let t=Date.parse(start);t<=Date.parse(latest);t+=86400000){
    const date=new Date(t).toISOString().slice(0,10);
    try{if(sessionCalendar(window.mic,date).open)dates.push(date);}
    catch(e){
      if(!e.message.startsWith('MARKET_CALENDAR_YEAR_NOT_APPROVED '))throw e;
      const partial=remainingSessions(window.mic,new Date(t+86400000));
      if(!partial)unknown.push(date);
      else if(partial.sessions.some(x=>x.day===date))dates.push(date);
    }
  }
  return {dates:dates.reverse(),unknown,blocked:unknown.length>0};
}

export async function candidateState(mic,date,file){
  if(file===null)return 'NO_REVIEW';
  const {catalog,catalogSha256}=await candidateReviewContext(mic,date);
  if(file.scope!=='CANDIDATE_DAILY_REVIEW'||file.market!==mic||file.session!==date||
     file.companies!==catalog.shares.length||file.catalogSha256!==catalogSha256)
    throw Error('CANDIDATE_CONTEXT');
  const review=publicCandidateReview({...file.review,catalogSha256},catalog,date,catalogSha256);
  if(!Object.hasOwn(file,'forwardArchive'))return review.status==='BLOCKED'?'BLOCKED':'NO_ENVELOPE';
  if(review.status!=='REVIEWED')throw Error('REVIEW_REQUIRED');
  checkedForwardArchive(file.forwardArchive,mic,date,catalogSha256);
  return 'ENVELOPE_PRESENT_UNDECRYPTED';
}

export async function candidateSession(mic,date,read=optional){
  try{
    const file=read('research/admission/daily/'+date+'/'+mic+'.json');
    const candidate=await candidateState(mic,date,file);
    return {date,status:'NO_VERIFIED_ARCHIVE',candidate};
  }catch{
    // Keep the CLI failure and isolate errors to the affected session.
    return {date,status:'REJECTED',code:'CANDIDATE_REVIEW_REJECTED'};
  }
}

export async function forwardSessions(now,packets={},inputs={}){
  const pending=new Set(Object.keys(packets)),markets={},batch={};
  const windows=await europeWindow(now);
  const supplied=new Map(),rejected=[];
  function add(id,result){
    if(pending.has(id)||supplied.has(id))throw Error('DUPLICATE_FORWARD_INPUT');
    supplied.set(id,result);
  }
  for(const id of [...pending]){
    if(!/^BALT@\d{4}-\d{2}-\d{2}$/.test(id))continue;
    pending.delete(id);
    const {bytes,record}=packets[id];
    let days;
    try{days=replayBaltic(id.slice(5),bytes,record,now);}
    catch{rejected.push({id,code:'BALTIC_INPUT_REJECTED'});continue;}
    for(const [key,result] of Object.entries(days))add(key,result);
  }
  for(const [mic,bytes] of Object.entries(inputs)){
    if(!/^(XSTO|XCSE|XHEL|XICE)$/.test(mic))throw Error('UNKNOWN_NORDIC_INPUT');
    let result;
    try{
      result=Buffer.isBuffer(bytes)?replayNordic(mic,bytes,now):
        replayNordic(mic,bytes.bytes,now,bytes.reference);
    }
    catch{rejected.push({id:mic,code:'NORDIC_INPUT_REJECTED'});continue;}
    for(const day of result.sessions)add(mic+'@'+day.date,{...day,evidence:{
      sha256:result.inputSha256,inventory:result.inventory,archiveWrite:false,
      missingCollection:['NORMALIZED_INPUT_ONLY'],missingArchive:['NORMALIZED_INPUT_ONLY']}});
  }
  for(const window of windows){
    const mic=window.mic;
    const {dates,unknown,blocked}=dueDates(window);
    const sessions=[];
    markets[mic]={blocked,unknown,latest:window.dates?.at(-1)??null,sessions};
    const catalog=window.days&&dates.length?await loadCompanyCatalog(mic):null;
    const histories=new Map();
    function history(id){
      if(!histories.has(id))histories.set(id,optional('data/history/'+id+'.json'));
      return histories.get(id);
    }
    for(const date of dates){
      const id=mic+'@'+date;
      if(['XMIL','XOSL'].includes(mic)){
        sessions.push(await candidateSession(mic,date));
        continue;
      }
      for(const [venue,parent] of Object.entries(parentMarkets)){
        if(parent!==mic||!pending.delete(venue+'@'+date))continue;
        const growth=markets[mic].growth??=[];
        try{growth.push(checkGrowth(venue,date,packets[venue+'@'+date],now));}
        catch{growth.push({mic:venue,date,status:'REJECTED',code:'GROWTH_REJECTED'});}
      }
      if(mic==='XATH'){
        const key='ENAX@'+date;
        if(pending.delete(key)){
          try{(markets[mic].growth??=[]).push(growthReplay(date,packets[key],now));}
          catch{(markets[mic].growth??=[]).push({mic:'ENAX',date,status:'REJECTED',code:'GROWTH_REJECTED'});}
        }
      }
      if(catalog){
        const sheet=optional('data/daily-sessions/'+mic+'/'+date+'.json');
        if(!sheet){sessions.push({date,status:'MISSING_FILE'});continue;}
        const {counts}=reconcile(catalog,date,sheet,history);
        const gaps=Object.keys(counts).some(k=>!['VERIFIED','NO_TRADES','NOT_LISTED'].includes(k));
        sessions.push({date,status:gaps?'REPAIR':'CHECKED',counts});
      }else if(supplied.has(id)||pending.delete(id)){
        let result;
        try{
          if(supplied.has(id)){
            result=supplied.get(id);
            supplied.delete(id);
          }else if(mic==='XPRA'){
            result=replayPrague(date,packets[id],now);
          }else{
            const {bytes,record}=packets[id];
            result=replayRegional(mic,date,bytes,record,now,batch);
          }
        }
        catch(error){
          // Reject this packet without emitting source content or authorizing retries.
          const code=['REGIONAL_EVIDENCE','REGIONAL_CATALOG','REGIONAL_INPUT','REPLAY_DATE',
            'XPRA_WINDOW','XPRA_EVIDENCE','XPRA_CHANGED','XPRA_PACKAGE','XPRA_CONTEXT','XPRA_LINE',
            'XPRA_REPLAY','XPRA_EXTENSION','XPRA_COVERAGE'].includes(error.message)
            ?error.message:'VALIDATION_FAILED';
          sessions.push({date,status:'REJECTED',code});
          continue;
        }
        const {review,evidence,unbound}=result;
        let baltic;
        if(['XTAL','XRIS','XLIT'].includes(mic)){
          const all=[...review,...result.outside];
          if(all.some(r=>r.market!==mic||r.date!==date)||result.outside.length>unbound)
            throw Error('BALTIC_SCOPE');
          const tally=(rows,key)=>Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r[key]??'NO_CHECK'))
            .map(([state,items])=>[state,items.length]));
          baltic={outside:tally(result.outside,'status'),open:tally(all,'openCheck'),close:tally(all,'closeCheck'),
            bothPendingProof:all.filter(r=>r.openCheck==='OPEN_MATCH_REQUIRES_PROOF'&&
              r.closeCheck==='CLOSE_MATCH_REQUIRES_PROOF').length};
        }
        if(evidence.archiveWrite!==false||review.some(r=>r.market!==mic||r.date!==date))
          throw Error('ARCHIVE_SCOPE');
        let extra;
        if(result.additional){
          if(result.additional.some(r=>r.market!==mic||r.date!==date||r.reviewStatus!=='UNBOUND'))
            throw Error('EXTRA_SCOPE');
          extra={referenceSha256:result.referenceSha256,counts:Object.fromEntries(
            Object.entries(Object.groupBy(result.additional,r=>r.status)).map(([k,v])=>[k,v.length])),
            bothPendingProof:result.additional.filter(r=>r.openCheck==='OPEN_MATCH_REQUIRES_PROOF'&&
              r.closeCheck==='CLOSE_MATCH_REQUIRES_PROOF').length};
        }
        const counts=Object.fromEntries(Object.entries(Object.groupBy(review,r=>r.status)).map(([k,v])=>[k,v.length]));
        sessions.push({date,status:'UNARCHIVED',counts,unbound,
          ...(evidence.gaps?{lineChecks:evidence.gaps}:{}),...(extra?{extra}:{}),...(baltic?{baltic}:{}),sha256:evidence.sha256,inventory:evidence.inventory,
          missingCollection:evidence.missingCollection,missingArchive:evidence.missingArchive});
      }else sessions.push({date,status:'NO_VERIFIED_ARCHIVE'});
    }
  }
  if(pending.size||supplied.size)throw Error('UNUSED_FORWARD_INPUT');
  return {markets,rejected,newPairs:0,archiveWrite:false,publicationApproved:false,modelInput:false};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    const {inputs,regional}=readWideInputs(args.filter(a=>!/^(ENAX|XZAP|XLJM)@/.test(a)));
    for(const arg of args.filter(a=>/^(ENAX|XZAP|XLJM)@/.test(a))){
      const [,id,path]=/^((?:ENAX|XZAP|XLJM)@\d{4}-\d{2}-\d{2})=(.+)$/.exec(arg)??[];
      if(!id||regional[id])throw Error('GROWTH_INPUT');
      regional[id]={bytes:readFileSync(path),record:optional(path+'.json'),inventory:readFileSync(path+'.lines.json')};
    }
    const report=await forwardSessions(new Date(),regional,inputs);
    console.log(JSON.stringify(report));
    if(report.rejected.length||Object.values(report.markets).some(m=>[...m.sessions,...(m.growth??[])].some(s=>s.status==='REJECTED')))process.exitCode=1;
  }catch{console.error('FORWARD_SESSION_CHECK_FAILED');process.exitCode=1;}
}
