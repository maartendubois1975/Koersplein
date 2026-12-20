// Private research output. A source comparison never establishes archive coverage.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {activityReview} from './prague-activities.mjs';
import {selectionSessions} from './selection-sessions.mjs';
import {primaryLines} from './primary-lines.mjs';

const read=file=>JSON.parse(readFileSync(file));
const report=name=>read('research/admission/2026-12-20/'+name+'.json');
const primary=report('primary-lines');
const sessions=report('selection-sessions');
const prague=report('prague-activity-review');

export function classifyTiming(observed,session){
  if(!observed) return 'NO_EVIDENCE';
  if(typeof observed!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(observed)||
    !Number.isFinite(Date.parse(observed))||new Date(observed).toISOString().slice(0,10)!==observed)
    throw Error('INVALID_OBSERVATION');
  return observed===session?'SAME_DAY_UNCONFIRMED':observed<session?'EARLIER':'LATER';
}

// A source candidate with an outstanding line check is still blocked.
export function segmentProgress(list){
  return Array.from(Map.groupBy(list,r=>r.segment??null),([segment,rows])=>{
    const tasks=rows.map(({pending})=>{
      if(!Array.isArray(pending)||pending.some(x=>typeof x!=='string'||!x))
        throw Error('INVALID_PENDING');
      return pending.find(x=>x!=='CHECK_DAILY_SOURCE')??pending[0]??'NO_PENDING_CHECK';
    });
    return {segment,lines:rows.length,withEvidence:rows.filter(r=>r.observed).length,
      nextChecks:Object.fromEntries(Object.entries(Object.groupBy(tasks,x=>x))
        .map(([task,items])=>[task,items.length]))};
  });
}

export function coverage(rows,history){
  const replay=selectionSessions(rows,history,primary,new Date('2026-12-20T00:00:00Z'));
  if(digest(replay)!==digest(sessions)) throw Error('SESSION_REPORT_DRIFT');
  const xpra=activityReview();
  if(digest(xpra.summary)!==digest(prague)) throw Error('PRAGUE_REPORT_DRIFT');
  const seen=new Set(),details=[];
  function append(market,line,proof,pending,days){
    const {isin,segment}=line;
    const symbol=line.xetra??line.symbol??null;
    const unit=line.currency??line.unit;
    const key=JSON.stringify([market,isin,segment,symbol,unit]);
    if(seen.has(key)||line.admitted!==false||line.storedPairs!==0||!days.length)
      throw Error('COVERAGE_SCOPE');
    seen.add(key);
    details.push({market,isin,segment,symbol,unit,pending,observed:proof?.observed??null,
      sessions:days.map(({session,comparison})=>({session,timing:classifyTiming(proof?.observed,session),
        comparison:comparison??'NOT_COLLECTED'})),newPairs:0,firstNew:null,lastNew:null});
  }
  primaryLines(rows,history).forEach((line,i)=>{
    const source=rows[i];
    if(source.market!==line.market||source.isin!==line.isin||source.unit!==line.unit||
      source.symbol!==line.symbol||source.segment!==line.segment) throw Error('LINE_DRIFT');
    append(line.market,line,source.proof,[...new Set([line.task,line.next])],replay.markets[line.market].sessions);
  });
  for(const row of xpra.details) append('XPRA',row,row.proof,row.pending,row.sessions);
  const markets={};
  for(const [mic,list] of Object.entries(Object.groupBy(details,r=>r.market))){
    const dates=list[0].sessions.map(s=>s.session);
    markets[mic]={segments:segmentProgress(list),lines:list.length,withEvidence:list.filter(r=>r.observed).length,
      sessions:dates.map((session,i)=>{
        const observations=list.map(row=>row.sessions[i]);
        if(observations.some(s=>s.session!==session)) throw Error('SESSION_DRIFT');
        const counts=key=>Object.fromEntries(Object.entries(Object.groupBy(observations,s=>s[key]))
          .map(([status,items])=>[status,items.length]));
        return {session,timing:counts('timing'),comparison:counts('comparison')};
      }),newPairs:0};
  }
  return {summary:{scope:'RESEARCH_ONLY',collectionAuthorized:false,publicationApproved:false,
    markets,detailsSha256:digest(details)},details};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=coverage(read(process.argv[2]),read(process.argv[3]));
  console.log(JSON.stringify(process.argv.includes('--details')?result.details:result.summary,null,2));
}
