// A shared issuer is a research lead only. Never copy proof between instruments.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {confirmedAim} from './issuer-activities.mjs';
import {digest} from './verify-session-history.mjs';

const key=r=>JSON.stringify([r.isin,r.symbol,r.unit,r.segment]);
export function primaryLines(rows,history){
  const byInstrument=Object.groupBy(rows,r=>r.isin);
  const byIssuer=Object.groupBy(rows.filter(r=>r.after.length===1&&r.after[0]),r=>r.after[0]);
  const london=Object.groupBy(history,key);
  return rows.map(r=>{
    const lei=r.after.length===1?r.after[0]:null;
    const peers=lei?byIssuer[lei].filter(x=>x.isin!==r.isin):[];
    const same=byInstrument[r.isin];
    const flags=[];
    if(!lei||r.registry!=='REGISTRY_MATCH'||(r.lei!=null&&r.lei!==lei)) flags.push('REGISTRY');
    if(lei&&same.some(x=>x.after.length===1&&x.after[0]!==lei)) flags.push('ISSUER_CONFLICT');
    if(same.some(x=>x.market!==r.market)) flags.push('MULTIPLE_MARKETS');
    if(same.some(x=>x.unit!==r.unit)) flags.push('MULTIPLE_UNITS');
    if(same.some(x=>x!==r&&x.market===r.market&&x.unit===r.unit)) flags.push('AMBIGUOUS_LINE');
    const matches=london[key(r)]??[];
    if(r.market==='XLON'&&(matches.length!==1||matches[0].status!=='DATED_MATCH'||
       matches[0].otherIsins.length||matches[0].annualMatches!==1)) flags.push('TRADING_HISTORY');
    const expectedTask=r.next==='CHECK_DAILY_SOURCE'&&matches[0]?.status!=='DATED_MATCH'
      ?'CHECK_TRADING_LINE':r.next;
    if(r.market==='XLON'&&matches.length===1&&matches[0].task!==expectedTask)
      flags.push('STALE_TRADING_DECISION');
    const task=r.market==='XLON'&&matches.length===1?expectedTask:r.next;
    if(task==='CHECK_DAILY_SOURCE'){
      const proof=r.proof;
      if(!lei||proof?.kind!=='ACTIVITY'||proof.lei!==lei||proof.isin!==r.isin||
         proof.market!==r.market||proof.unit!==r.unit||proof.symbol!==r.symbol||
         proof.legalName!==r.legalName||r.rights||!confirmedAim(r,proof))
        flags.push('PRIMARY_EVIDENCE');
    }
    let next=task;
    if(['CHECK_PRIMARY','CHECK_DAILY_SOURCE','VERIFY_ACTIVITY_AND_PRIMARY'].includes(task)){
      if(flags.length) next='CHECK_LINE_CONTEXT';
      else if(task==='CHECK_PRIMARY'&&peers.length) next='CHECK_PRIMARY_PER_CLASS';
    }
    return {market:r.market,segment:r.segment,isin:r.isin,symbol:r.symbol,unit:r.unit,lei,
      relatedIsins:[...new Set(peers.map(x=>x.isin))].sort(),flags,task,next,admitted:false,storedPairs:0};
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const inputs=['issuer-activities','lse-line-history'].map((name,i)=>{
    const rows=read(process.argv[i+2]);
    if(digest(rows)!==read('research/admission/2026-12-18/'+name+'.json').detailsSha256)
      throw Error('INPUT_CHANGED');
    return rows;
  });
  const result=primaryLines(...inputs);
  const counts=a=>Object.fromEntries(Object.entries(Object.groupBy(a,x=>x)).map(([k,v])=>[k,v.length]));
  const markets={};
  for(const [market,list] of Object.entries(Object.groupBy(result,r=>r.market))){
    markets[market]={lines:list.length,relatedLines:list.filter(x=>x.relatedIsins.length).length,
      flags:counts(list.flatMap(x=>x.flags)),tasks:counts(list.map(x=>x.next))};
  }
  console.log(JSON.stringify(process.argv.includes('--details')?result:{
    scope:'RESEARCH_ONLY',publicationApproved:false,storedPairs:0,inputs:inputs.map(x=>digest(x)),
    markets,detailsSha256:digest(result)
  },null,2));
}
