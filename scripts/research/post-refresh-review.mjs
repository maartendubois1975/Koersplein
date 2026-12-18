// Reconcile a listing report created AFTER the daily workflow with a prior verified baseline.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {candidateFlags} from './closed-session-review.mjs';
import {digest,replay,summary} from './verify-session-history.mjs';

const key=r=>r.market+'/'+r.listing;
const read=p=>JSON.parse(readFileSync(p));
// A new session must not rewrite earlier gaps or move the history boundaries.
export function continuity(old,h,day){
  const traded=h.latest==='VERIFIED';
  if(old.symbol!==h.symbol||h.first!==(old.first??(traded?day:null))||
     h.last!==(traded?day:old.last)||
     h.noTrades!==old.noTrades+Number(h.latest==='NO_TRADES')||
     h.notListed!==old.notListed+Number(h.latest==='NOT_LISTED')||
     digest(h.repairs.filter(x=>x.date<day))!==digest(old.repairs)||
     h.repairs.some(x=>x.date>day)) throw Error('HISTORY_DRIFT');
  const repairs=h.repairs.filter(x=>x.date===day);
  if(['NO_TRADES','NOT_LISTED','VERIFIED'].includes(h.latest)){
    if(repairs.length) throw Error('SPURIOUS_REPAIR');
    return null;
  }
  if(repairs.length!==1||repairs[0].listing!==h.listing||repairs[0].status!==h.latest)
    throw Error('REPAIR_MISMATCH');
  return old.latest===h.latest?'REPEATED':old.repairs.some(x=>x.status===h.latest)?'REOPENED':'FIRST';
}

export function delta(old,row,h,day){
  if(!old||!h||key(old)!==key(row)||key(h)!==key(row)||row.symbol!==h.symbol||
    row.selection!=='REGISTER'||row.session!==day||old.session>=day||
    !Number.isSafeInteger(old.verified)||old.verified<0) throw Error('IDENTITY');
  const added=Number(h.latest==='VERIFIED');
  if(row.official!==(added?'PAIR':h.latest)||h.verified!==old.verified+added||
    (added&&(h.last!==day||row.observedCurrency&&row.observedCurrency!==h.archiveCurrency)))
    throw Error('UNEXPECTED_CHANGE');
  return {...h,session:day,review:h.latest,newPairs:added,source:row.source,
    diagnostic:row.diagnostic,tapeHash:row.tapeHash};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [prior,day,oldPath,path]=process.argv.slice(2);
  const before=read(oldPath),rows=read(path);
  const root='research/admission/';
  if(digest(before)!==read(root+prior+'/closed-session-review.json').rowsSha256||
    digest(rows)!==read(root+day+'/listing-reconciliation.json').rowsSha256||
    before.some(r=>r.session!==prior)||rows.some(r=>r.session!==day)) throw Error('INPUT_CHANGED');
  const history=await replay(day);
  const index=list=>new Map(list.map(r=>[key(r),r]));
  const old=index(before),current=index(history);
  if(old.size!==before.length||current.size!==history.length||index(rows).size!==rows.length)
    throw Error('DUPLICATE');
  const result=[],counts={};
  for(const [market,list] of Object.entries(Object.groupBy(rows,r=>r.market))){
    const flags=['XMIL','XOSL'].includes(market)?
      candidateFlags(list,read(root+'daily/'+day+'/'+market+'.json'),day):null;
    const c=counts[market]={newPairs:0,states:{}};
    for(const row of list){
      const id=key(row);
      const item=flags?{...row,review:flags.get(id)??'CANDIDATE_ONLY',newPairs:0}:
        delta(old.get(id),row,current.get(id),day);
      if(!flags){
        const recurrence=continuity(old.get(id),item,day);
        if(recurrence){
          c.repairs??={};
          const group=c.repairs[item.latest]??={};
          group[recurrence]=(group[recurrence]??0)+1;
          item.recurrence=recurrence;
        }
        current.delete(id);
      }
      result.push(item);
      c.newPairs+=item.newPairs;
      c.states[item.review]=(c.states[item.review]??0)+1;
    }
  }
  if(current.size) throw Error('INCOMPLETE');
  console.log(JSON.stringify(process.argv.includes('--details')?result:{
    prior,day,archive:summary(history),counts,rowsSha256:digest(result),writes:0
  },null,2));
}
