import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseAthensDay} from '../../research/admission/athens/day-file.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
const positive='POSITIVE_VOLUME_INDICATION';
export function verify(bytes,request){
  if(!bytes) return {status:'FILE_MISSING'};
  const {mic,date,symbol,isin}=request;
  const {sha256,byIsin}=parseAthensDay(bytes,{mic,date});
  const row=byIsin.get(isin);
  if(!row||row.ticker!==symbol) return {sha256,status:'IDENTITY_CONFLICT'};
  if(row.close===null||row.status==='INCOMPLETE_OR_CONFLICT') return {sha256,status:'INCOMPLETE'};
  if(row.status==='NO_EXECUTION_REPORTED') return {sha256,status:'NO_EXECUTION_REPORTED'};
  return {sha256,status:row.close<row.low||row.close>row.high?'CLOSE_OUTSIDE_RANGE':'EXECUTION_IN_RANGE'};
}
export async function build(dir){
  const {screens,identities,baselineHash}=await read('2026-12-14/athens-reference-dates');
  const {results,baselineHash:hash}=await read('athens/peer-review-2026-12-11');
  const {shares}=await read('athens/candidate-companies');
  if(hash!==baselineHash) throw Error('ATHENS_BASELINE');
  const {secondary}=await read('2026-12-14/policy-windows');
  const requests=new Map();
  for(const s of results){
    const panel=screens.find(p=>p.symbol===s.symbol);
    function add(symbol,date,status){
      if(status===positive) return;
      if(!['ZERO_VOLUME_UNCONFIRMED','POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE'].includes(status)) throw Error('UNKNOWN_STATUS');
      const matches=identities.filter(x=>x.symbol===symbol);
      const [r]=matches;
      if(matches.length!==1||date<r.start||!sessionCalendar(r.mic,date).open||
        !shares.some(x=>x.symbol===symbol&&x.primaryMic===r.mic&&x.isin===r.isin)) throw Error('DAY_SCOPE');
      const key=[date,r.mic,r.isin].join('/');
      const prior=requests.get(key);
      if(prior&&prior.secondary!==status) throw Error('DAY_CONFLICT');
      const policy=secondary.find(x=>x.symbol===s.symbol).observations;
      const events=[...panel.windows,...policy].filter(w=>[w.before?.date??w.before,w.after?.date??w.after].includes(date)).map(w=>w.id);
      requests.set(key,{date,symbol,isin:r.isin,mic:r.mic,secondary:status,
        events:[...new Set([...(prior?.events??[]),...events])]});
    }
    for(const x of s.exceptions) add(s.symbol,x.date,x.status);
    for(const p of s.peers) for(const x of p.exceptions){
      if(x.subject!==(s.exceptions.find(t=>t.date===x.date)?.status??positive)) throw Error('SUBJECT_CONFLICT');
      add(p.symbol,x.date,x.peer);
    }
  }
  const checks=[];
  for(const [key,r] of [...requests].sort(([a],[b])=>a.localeCompare(b))){
    let bytes;
    if(dir) try{bytes=await readFile(join(dir,r.date+'-'+r.mic+'.txt'));}
    catch(e){if(e.code!=='ENOENT') throw e;}
    checks.push({...r,file:verify(bytes,r)});
  }
  return {baselineHash,retrospectiveOnly:true,publicationApproved:false,modelInput:false,checks};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
