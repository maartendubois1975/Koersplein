import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {boundary} from './reference-identity.mjs';
import {timeline} from './segment-year.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/2026-12-14/'+n+'.json'));
export function flags(r,id,prior,date){
  const found=r.exceptions.find(x=>x.date===date);
  const review=r.review.find(x=>x.date===date);
  const identity=boundary(id,date);
  const earlier=identity==='EARLIER_VERSION_REQUIRED'&&prior&&prior.start<=date&&date<=prior.end;
  const reasons=[];
  if(identity!=='RETROSPECTIVE_MATCH'&&!earlier) reasons.push(identity);
  if(found) reasons.push(found.status);
  if(review&&review.status!=='TRADED') reasons.push(review.status);
  if(review?.laterNotice) reasons.push('LATER_NOTICE');
  return reasons;
}
export async function build(){
  const {post,listings}=await read('two-year-review');
  const {rows}=await read('reference-identity');
  const {versions}=await read('milan-versions');
  const split=await read('kongsberg-split');
  const summary=[];
  for(const r of listings){
    const {symbol,mic,isin,market}=r;
    const same=x=>x.symbol===symbol&&x.mic===mic&&x.isin===isin;
    const ids=rows.filter(same),version=versions.find(same);
    if(ids.length!==1||ids[0].catalogSha256!==r.catalogSha256||
      (version&&(version.current!==ids[0].recordId||version.lei!==ids[0].lei))) throw Error('SESSION_SCOPE');
    const dates=timeline([],mic,post.startdate,post.enddate).sessions.map(x=>x.date);
    for(const entries of [r.exceptions,r.review]){
      if(entries.some(x=>!dates.includes(x.date))||new Set(entries.map(x=>x.date)).size!==entries.length)
        throw Error('SESSION_KEY');
    }
    if(dates.length!==r.prior.count+r.overlap.count||
       dates.length!==r.prior.positiveInRange+r.overlap.positiveInRange+r.exceptions.length) throw Error('SESSION_COUNT');
    const groups=new Map();
    for(const date of dates){
      const reasons=flags(r,ids[0],version?.prior,date);
      if(isin===split.newIsin&&split.quarantinedSessions.includes(date)!==reasons.includes('BEFORE_ISIN'))
        throw Error('SPLIT_CONFLICT');
      const key=reasons.join('|');
      if(!groups.has(key)) groups.set(key,{reasons,count:0,first:date});
      const g=groups.get(key);
      g.count++;
      g.last=date;
    }
    summary.push({market,mic,isin,symbol,total:dates.length,clear:groups.get('')?.count??0,groups:[...groups.values()]});
  }
  return {post,retrospectiveOnly:true,publicationApproved:false,modelInput:false,summary};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(),null,2));
