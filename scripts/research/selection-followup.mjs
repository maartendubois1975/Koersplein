// Offline comparison. A prior decision is never an admission or collection permit.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {primaryLines} from './primary-lines.mjs';
import {selectionSessions} from './selection-sessions.mjs';
import {replayRepairs} from './session-repairs.mjs';

const key=r=>JSON.stringify([r.market,r.isin,r.segment,r.symbol,r.unit]);
function index({rows,lines,decisions}){
  const map=new Map();
  if(rows.length!==decisions.length) throw Error('FOLLOWUP_SCOPE');
  const histories=Object.groupBy(lines,r=>key({...r,market:'XLON'}));
  rows.forEach((row,i)=>{
    const id=key(row),decision=decisions[i];
    if(!row.market||row.mic!==row.market||!row.isin||!row.unit||map.has(id)||key(decision)!==id||
      [row,decision].some(x=>x.admitted!==false||x.storedPairs!==0)) throw Error('FOLLOWUP_IDENTITY');
    const history=histories[id]??[];
    if(history.length!==(row.market==='XLON'?1:0)) throw Error('FOLLOWUP_HISTORY');
    map.set(id,{row,decision,stamp:digest([row,decision,history])});
  });
  if(lines.length!==rows.filter(r=>r.market==='XLON').length) throw Error('FOLLOWUP_HISTORY');
  return map;
}

export function followup(previous,current){
  const before=index(previous),after=index(current);
  const changes=[],sources=[],counts={};
  for(const [id,{row,decision,stamp}] of after){
    const old=before.get(id);
    const status=!old?'NEW':old.stamp===stamp?'UNCHANGED':
      !old.row.proof&&row.proof&&digest({...old.row,proof:null,next:null})===
      digest({...row,proof:null,next:null})?'EVIDENCE_ADDED':'RECHECK';
    const market=counts[row.market]??={};
    market[status]=(market[status]??0)+1;
    if(status==='UNCHANGED'&&row.proof) market.unchangedEvidence=(market.unchangedEvidence??0)+1;
    if(status!=='UNCHANGED') changes.push({id,status,next:decision.next});
    if(decision.next!=='CHECK_DAILY_SOURCE') continue;
    if(decision.flags.length||!row.proof?.observed) throw Error('FOLLOWUP_SOURCE');
    const oldDays=previous.sessions.markets[row.market]?.sessions??[];
    for(const day of current.sessions.markets[row.market].sessions){
      const prior=oldDays.find(s=>s.session===day.session);
      const reason=status!=='UNCHANGED'?'SELECTION_CHANGED':!prior?'NEW_SESSION':
        digest(prior.products)!==digest(day.products)?'SOURCE_CHANGED':null;
      if(!reason) continue;
      const rightsBlocked=!day.products.length||day.products.every(p=>
        p.missingForCollection.length||p.missingForArchive.length);
      sources.push({id,session:day.session,reason,rightsBlocked,
        evidencePredatesSession:row.proof.observed<day.session,collectionAuthorized:false});
    }
  }
  for(const id of before.keys()) if(!after.has(id)) changes.push({id,status:'ABSENT_FROM_SNAPSHOT',next:'REVIEW_LISTING'});
  return {counts,changes,sources};
}

export function repairDelta(oldRows,newRows){
  const group=rows=>{
    const result=new Map();
    for(const row of rows){
      const id=JSON.stringify([row.market,row.listing,row.date]);
      if(result.has(id)) throw Error('DUPLICATE_REPAIR');
      result.set(id,digest(row));
    }
    return result;
  };
  const old=group(oldRows),current=group(newRows);
  return newRows.filter(r=>old.get(JSON.stringify([r.market,r.listing,r.date]))!==
    current.get(JSON.stringify([r.market,r.listing,r.date])));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [sha,priorRows,priorLines,priorRepairs,rows,lines]=process.argv.slice(2);
  if(!/^[a-f0-9]{40}$/.test(sha)) throw Error('FULL_COMMIT_REQUIRED');
  const read=p=>JSON.parse(readFileSync(p));
  const report=(name,old)=>{
    const file='research/admission/2026-12-20/'+name+'.json';
    return old?JSON.parse(execFileSync('git',['show',sha+':'+file])):read(file);
  };
  const now=new Date();
  function snapshot(a,b,old){
    const rows=read(a),lines=read(b),primary=report('primary-lines',old);
    const sessions=report('selection-sessions',old);
    if(sessions.selectionSha256!==primary.detailsSha256||sessions.collectionAuthorized!==false||
       sessions.publicationApproved!==false||sessions.storedPairs!==0) throw Error('FOLLOWUP_REPORT');
    const replay=selectionSessions(rows,lines,primary,now);
    if(!old&&digest(replay)!==digest(sessions)) throw Error('REFRESH_SESSION_WINDOW');
    return {rows,lines,decisions:primaryLines(rows,lines),sessions};
  }
  const result=followup(snapshot(priorRows,priorLines,true),snapshot(rows,lines,false));
  const prior=read(priorRepairs),current=await replayRepairs(now);
  if(digest(prior)!==report('session-repairs',true).detailsSha256||
    digest(current.summary)!==digest(report('session-repairs',false))) throw Error('REFRESH_REPAIRS');
  const repairs=repairDelta(prior,current.details);
  const details={...result,repairs};
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    scope:'OFFLINE_ONLY',baseline:sha,counts:result.counts,changed:result.changes.length,
    candidateSessions:result.sources.length,rightsBlocked:result.sources.filter(x=>x.rightsBlocked).length,
    evidencePredatesSession:result.sources.filter(x=>x.evidencePredatesSession).length,
    pendingRepairs:current.details.length,newOrChangedRepairs:repairs.length,
    collectionAuthorized:false,publicationApproved:false,newPairs:0,detailsSha256:digest(details)
  },null,2));
}
