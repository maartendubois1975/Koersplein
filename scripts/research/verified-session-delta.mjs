// Compare committed bars only. An unchanged bar never counts as an addition.
import {execFileSync} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {reconcile} from './europe-pair-check.mjs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';

export function compareBars(before,after,date){
  const old=before?.bars??[],bars=after.bars;
  if(before&&['mic','isin','symbol','currency'].some(k=>before.instrument[k]!==after.instrument[k]))
    throw Error('LINE_CHANGED');
  if(!Array.isArray(old)||!Array.isArray(bars)||new Set(bars.map(b=>b.date)).size!==bars.length)
    throw Error('BAR_STRUCTURE');
  if(isDeepStrictEqual(old,bars))return 'EXISTING';
  if(old.some(b=>b.date===date)||!isDeepStrictEqual(old,bars.filter(b=>b.date!==date)))
    throw Error('HISTORY_CHANGED');
  return 'ADDED';
}
const git=(...args)=>execFileSync('git',args,{maxBuffer:128000000,stdio:['pipe','pipe','ignore']}).toString().trim();
function histories(ref,ids){
  const files=new Set(git('ls-tree','-r','--name-only',ref,'data/history').split('\n'));
  const keys=ids.filter(id=>files.has('data/history/'+id+'.json'));
  const input=keys.map(id=>ref+':data/history/'+id+'.json\n').join('');
  const buf=execFileSync('git',['cat-file','--batch'],{input,maxBuffer:128000000,stdio:['pipe','pipe','ignore']});
  let offset=0;
  const result=new Map();
  for(const id of keys){
    const end=buf.indexOf(10,offset);
    const match=/^[a-f0-9]+ blob (\d+)$/.exec(buf.toString('ascii',offset,end));
    if(!match)throw Error('OBJECT');
    offset=end+1;
    result.set(id,JSON.parse(buf.subarray(offset,offset+Number(match[1]))));
    offset+=Number(match[1])+1;
  }
  if(offset!==buf.length)throw Error('TRAILING');
  return result;
}
export async function delta(base,date){
  if(!/^[a-f0-9]{40}$/.test(base)||!validSessionDate(date)||date<'2026-12-21')throw Error('SCOPE');
  const head=git('rev-parse','HEAD');
  git('merge-base','--is-ancestor',base,head);
  const markets={};
  for(const mic of ['XAMS','XBRU','XDUB','XLIS','XPAR']){
    if(!sessionCalendar(mic,date).open||date>latestClosedSession(mic,new Date()))continue;
    const path='data/daily-sessions/'+mic+'/'+date+'.json';
    if(!git('ls-tree',head,path)){markets[mic]={status:'MISSING_FILE'};continue;}
    const sheet=JSON.parse(git('show',head+':'+path)),catalog=await loadCompanyCatalog(mic);
    const ids=reconcile(catalog,date,sheet,()=>null).details.map(r=>r.listing);
    const before=histories(base,ids),after=histories(head,ids);
    const {counts,details}=reconcile(catalog,date,sheet,id=>after.get(id));
    const result={counts,added:0,existing:0,repairs:[]};
    for(const {listing,status} of details){
      if(status==='VERIFIED'){
        const state=compareBars(before.get(listing),after.get(listing),date);
        result[state==='ADDED'?'added':'existing']++;
      }else if(!['NO_TRADES','NOT_LISTED'].includes(status)){
        result.repairs.push({listing,status,source:path,next:'VERIFY_OFFICIAL_SESSION'});
      }
    }
    markets[mic]=result;
  }
  return {base,head,date,markets};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.log(JSON.stringify(await delta(...process.argv.slice(2))));}
  catch{console.error('DELTA_REJECTED');process.exitCode=1;}
}
