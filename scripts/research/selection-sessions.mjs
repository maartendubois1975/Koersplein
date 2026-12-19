// Offline only. A candidate for source research never authorizes a request.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {remainingSessions} from './december-window.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {products,preflight} from './business-rights.mjs';
import {unit} from './listing-units.mjs';
import {primaryLines} from './primary-lines.mjs';
import {digest} from './verify-session-history.mjs';

export function marketWindow(mic,now){
  let dates,partial;
  try { dates=closedWindow(mic,now); }
  catch(error){
    if(!/^MARKET_CALENDAR_YEAR_NOT_APPROVED \d{4}$/.test(error.message)) throw error;
    partial=remainingSessions(mic,now);
    if(!partial) return {calendar:error.message,sessions:[]};
    dates=partial.sessions.map(x=>x.day);
  }
  const sources=products().filter(p=>p.mic===mic);
  return {calendar:partial?'PARTIAL_RESEARCH_ONLY':'CLOSED_WINDOW',...(partial?{partial}:{}),sessions:dates.map(session=>({
    session,products:sources.map(({product})=>{
      const {missing,existingForwardRoute}=preflight(mic,product,session);
      return {product,missingForCollection:missing.collect,missingForArchive:missing.archive,
        existingForwardRoute};
    })
  }))};
}

export function selectionSessions(rows,history,report,now){
  if(report.scope!=='RESEARCH_ONLY'||report.publicationApproved!==false||report.storedPairs!==0||
     digest(rows)!==report.inputs?.[0]||digest(history)!==report.inputs?.[1])
    throw Error('SELECTION_INPUT');
  const decisions=primaryLines(rows,history);
  if(digest(decisions)!==report.detailsSha256) throw Error('SELECTION_REPLAY');
  const markets={};
  for(const mic of ['XLON','XSWX']){
    const list=decisions.filter(r=>r.market===mic);
    const candidates=list.filter(r=>r.next==='CHECK_DAILY_SOURCE');
    const seen=new Set(),units={};
    for(const row of candidates){
      if(row.flags.length||!row.lei||!row.isin||seen.has(row.isin)) throw Error('AMBIGUOUS_CANDIDATE');
      seen.add(row.isin);
      const basis=unit(mic,row.unit);
      units[row.unit]??={...basis,lines:0};
      units[row.unit].lines++;
    }
    markets[mic]={lines:list.length,sourceCandidates:candidates.length,units,
      ...marketWindow(mic,now)};
  }
  return {scope:'RESEARCH_ONLY',selectionSha256:report.detailsSha256,
    collectionAuthorized:false,publicationApproved:false,storedPairs:0,markets};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=file=>JSON.parse(readFileSync(file));
  const report=read('research/admission/2026-12-19/primary-lines.json');
  console.log(JSON.stringify(selectionSessions(read(process.argv[2]),read(process.argv[3]),report,new Date()),null,2));
}
