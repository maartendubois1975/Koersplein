import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {identity,boundary} from './reference-identity.mjs';
import {evidence} from './athens-predecessors.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Athens'});
export function assess(w,admission,subject,references){
  const day=local.format(new Date(w.available_at));
  if(!w.before||!w.after||w.before.date>=day||w.after.date<=day||
     !(Date.parse(admission.availableAt)<=Date.parse(w.available_at))||
     admission.date!==subject.start||admission.date>w.before.date) throw Error('ATHENS_ORDER');
  const all=[subject,...references];
  if(new Set(all.map(x=>x.lei)).size!==all.length) throw Error('ATHENS_REPEATED_ISSUER');
  const blocked=all.filter(r=>[w.before,w.after].some(s=>boundary(r,s.date)!=='RETROSPECTIVE_MATCH')).map(r=>r.symbol);
  return {id:w.id,availableAt:w.available_at,sourceSha256:w.sourceSha256,before:w.before.date,after:w.after.date,
    blocked,laterCapture:all.some(r=>Date.parse(r.observedAt)>Date.parse(w.available_at)),
    laterFirdsPublication:all.some(r=>Date.parse(r.publication)>Date.parse(w.available_at)),
    secondaryPair:[w.before,w.after].every(x=>x.status==='POSITIVE_VOLUME_INDICATION')};
}
export function peerIssues(peers,w){
  return peers.flatMap(p=>{
    const issues=[];
    for(const side of ['before','after']){
      const date=w[side].date;
      const row=p.exceptions.find(x=>x.date===date);
      if(row&&row.peer!=='POSITIVE_VOLUME_INDICATION')
        issues.push({symbol:p.symbol,side,date,status:row.peer});
    }
    const releases=p.releases.filter(e=>e.id===w.id&&e.nextSession===w.after.date);
    const expected=w.after.status==='POSITIVE_VOLUME_INDICATION'&&!issues.some(i=>i.side==='after');
    if(releases.length!==1||releases[0].consistentPair!==expected) throw Error('ATHENS_RELEASE_PAIR');
    return issues;
  });
}
export async function build(dir){
  const {rows}=await read('2026-12-12/firds-listings');
  const {members,panels,baselineHash}=await read('athens/market-context-2026-12-11');
  const {results,baselineHash:peerHash}=await read('athens/peer-review-2026-12-11');
  const {records}=await read('athens/admissions-2026-12-12');
  if(baselineHash!==peerHash) throw Error('BASELINE');
  const identities=[];
  for(const x of [...members,...records,...results.flatMap(y=>y.peers)]){
    const matches=rows.filter(r=>r.symbol===x.symbol&&r.isin===x.isin&&r.mic===x.mic);
    if(matches.length!==1||x.lei&&matches[0].lei!==x.lei) throw Error('ATHENS_SCOPE');
    const [r]=matches,sources=[];
    const raw=await evidence(dir,r.isin,r.url,sources);
    if(sources[0].sha256!==r.sha256) throw Error('FIRDS_HASH');
    const {isin,mic,lei,symbol}=r;
    const verified=identity({isin,mic,lei,symbol},JSON.parse(raw),r.observedAt);
    if(verified.recordId!==r.recordId||verified.start!==r.start) throw Error('ATHENS_RECORD');
    identities.push({...verified,url:r.url,sha256:r.sha256,observedAt:r.observedAt});
  }
  const lookup=x=>identities.find(y=>y.isin===x.isin&&y.mic===x.mic);
  const screens=panels.map(p=>{
    const admission=records.find(x=>x.symbol===p.symbol);
    const peers=results.find(x=>x.symbol===p.symbol).peers;
    const refs=[...members,...peers].map(lookup);
    const windows=p.windows.map(w=>{
      const check=assess(w,admission,lookup(admission),refs);
      const issues=peerIssues(peers,w);
      const peerExceptions=[...new Set(issues.map(x=>x.symbol))];
      return {...check,issues,peerExceptions,marketExceptions:w.excludedReferences};
    });
    return {symbol:p.symbol,admissionUrl:admission.pageUrl,admissionAvailableAt:admission.availableAt,
      market:members.map(x=>x.symbol),peers:peers.map(x=>x.symbol),windows};
  });
  return {baselineHash,retrospectiveOnly:true,publicationApproved:false,modelInput:false,identities,screens};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
