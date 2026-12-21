// Read-only replay of pinned captures. Never emit prices or assert archive eligibility.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validSessionDate} from '../../daily-session-view.mjs';
import {regionalList} from './southeast.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

const venues={XZAG:['southeast','zse.hr','zagreb'],XLJU:['europe-round','ljse.si','ljubljana'],
  XZAP:['growth-venues','zse.hr'],XLJM:['growth-venues','ljse.si']};
const json=file=>JSON.parse(readFileSync(file));
const hash=b=>createHash('sha256').update(b).digest('hex');
export function inspectCapture(mic,date,proof,bytes){
  if(!Object.hasOwn(venues,mic)||!validSessionDate(date)) throw Error('CAPTURE_CONTEXT');
  const url='https://rest.'+venues[mic][1]+'/web/Bvt9fe2peQ7pwpyYqODM/price-list/'+mic+'/'+date+'/csv?language=EN';
  if(proof.url!==url||proof.sha256!==hash(bytes)||!bytes.length||bytes.length>8000000) throw Error('CAPTURE_EVIDENCE');
  if(venues[mic][2]&&!sessionCalendar(mic,date).open) throw Error('CAPTURE_CLOSED');
  try{
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    if(raw.split(/\r?\n/).some(line=>line.split(',').some(cell=>cell.includes('"')&&!/^"[^"]*"$/.test(cell))))
      throw Error('QUOTING');
    return regionalList(raw,date,mic,{strict:true,includeSegment:true});
  }catch{throw Error('CAPTURE_SCHEMA');}
}

export function lineStatus(catalog,mic,isin,r){
  const entries=catalog?.get(isin);
  return !r.symbol?.trim()?'MISSING_SYMBOL':r.currency!=='EUR'?'UNIT_REVIEW':
    !catalog?'NO_CATALOG':!entries?'OUTSIDE_CATALOG':entries.length!==1?'AMBIGUOUS':
    entries[0].mic!==mic||entries[0].symbol!==r.symbol||entries[0].currency!==r.currency?'LINE_REVIEW':'MATCH';
}

export function replay(mic,dir){
  const [name,,city]=venues[mic];
  const manifest='research/admission/2026-12-14/'+name+'.json';
  const sources=json(manifest).sources.filter(x=>x.url.includes('/price-list/'+mic+'/'));
  const catalog=city?Map.groupBy(json('data/euronext-'+city+'.json').shares,s=>s.isin):null;
  const lines=new Set(),dates=new Set(),states={},gaps={},segments={},missing=[];
  const bump=(obj,key)=>obj[key]=(obj[key]??0)+1;
  let previous,added=0,absent=0;
  for(const proof of sources.sort((a,b)=>a.url.localeCompare(b.url))){
    const date=proof.url.split('/').at(-2);
    if(!validSessionDate(date)||dates.has(date)) throw Error('SESSION_SCOPE');
    dates.add(date);
    const rows=inspectCapture(mic,date,proof,readFileSync(join(dir,date)));
    const current=new Set();
    for(const [isin,r] of rows){
      const key=JSON.stringify([mic,isin,r.symbol,r.segment,r.model,r.currency]);
      current.add(key);
      lines.add(key);
      bump(segments,r.segment);
      const gap=lineStatus(catalog,mic,isin,r);
      bump(gaps,gap);
      bump(states,r.status==='CHECKED'?'PAIR_REQUIRES_PROOF':r.status==='ZERO_REPORTED'?'ZERO_VOLUME_REVIEW':r.status);
    }
    if(previous){
      for(const key of current) if(!previous.has(key)) added++;
      for(const key of previous) if(!current.has(key)) absent++;
    }
    previous=current;
  }
  if(!dates.size) throw Error('NO_CAPTURE');
  const [first]=dates,last=[...dates].at(-1);
  if(city) for(let d=Date.parse(first);d<=Date.parse(last);d+=86400000){
    const day=new Date(d).toISOString().slice(0,10);
    if(sessionCalendar(mic,day).open&&!dates.has(day)) missing.push(day);
  }
  return {mic,manifestSha256:hash(readFileSync(manifest)),first,last,files:dates.size,
    missingSessions:city?missing:null,distinctLines:lines.size,added,absent,segments,gaps,states};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const markets=Object.keys(venues).map((mic,i)=>replay(mic,process.argv[i+2]));
    console.log(JSON.stringify({markets,storedPairs:0,confirmedNoTrade:0,publicationApproved:false,modelInput:false},null,2));
  }catch(e){console.error(/^(CAPTURE_[A-Z_]+|SESSION_SCOPE|NO_CAPTURE)$/.test(e.message)?e.message:'REPLAY_FAILED');process.exitCode=1;}
}
