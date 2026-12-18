// Dated segment observations cannot establish the current primary listing.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

const ordinary=new Set(['Blue Chip Shares','Mid & Small Cap Shares','Sparks Shares']);
const read=file=>JSON.parse(readFileSync(file));
const key=(isin,unit)=>isin+'/'+unit;
export function timeline(observations,units){
  const catalog=new Map();
  for(const u of units.filter(x=>x.mic==='XSWX')){
    const id=key(u.isin,u.quoteUnit);
    if(catalog.has(id)) throw Error('DUPLICATE_CATALOG');
    catalog.set(id,u);
  }
  const dates=Object.groupBy(observations,r=>key(r[0],r[1]));
  return [...new Set([...catalog.keys(),...Object.keys(dates)])].sort().map(id=>{
    const [isin,unit]=id.split('/');
    const u=catalog.get(id);
    const days=Object.groupBy(dates[id]??[],r=>r[2]);
    const history=[],checks=new Set(u?.checks??[]);
    if(!u) checks.add('OUTSIDE_CATALOG_OR_UNIT');
    if(!isValidIsin(isin)) checks.add('ISIN');
    if(!u?.lei) checks.add('ISSUER_ID');
    const conflicts=[];
    for(const day of Object.keys(days).sort()){
      const list=days[day];
      if(list.length!==1){
        conflicts.push(day);
        checks.add('MULTIPLE_LINES');
        continue;
      }
      const [,,,segment,valor,issuer,type]=list[0];
      if(!ordinary.has(segment)) checks.add('SECONDARY_OR_SEPARATE');
      if(!issuer||!/^\d+$/.test(valor)) checks.add('IDENTITY');
      if(/^\d+$/.test(u?.catalogSymbol)&&u.catalogSymbol!==valor) checks.add('VALOR_MISMATCH');
      const last=history.at(-1);
      if(last&&last.segment===segment&&last.valor===valor&&last.issuer===issuer&&last.type===type){
        last.last=day;
        last.days++;
      }else history.push({first:day,last:day,days:1,segment,valor,issuer,type});
    }
    if(!history.length) checks.add('NO_UNIQUE_OBSERVATION');
    if(history.length>1) checks.add('REFERENCE_CHANGE');
    if(!history.at(-1)?.last.startsWith('2026-11')) checks.add('NO_NOVEMBER_REFERENCE');
    if(u&&u.next!=='CHECK_SEGMENT_AND_PRIMARY') checks.add('PRIOR_REVIEW');
    return {isin,unit,mic:'XSWX',lei:u?.lei??null,history,conflicts,checks:[...checks],
      next:checks.size?'REVIEW':'VERIFY_CURRENT_PRIMARY_AND_ACTIVITY',admitted:false,storedPairs:0};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const units=read(process.argv[2]);
  const proof=read('research/admission/2026-12-17/listing-units.json');
  if(digest(units)!==proof.detailsSha256||
    digest(read('research/admission/2026-12-14/central-europe.json'))!==proof.centralDigest)
    throw Error('INPUT_CHANGED');
  const obs=JSON.parse(execFileSync('python3',['scripts/research/six-segments.py',process.argv[3]],
    {maxBuffer:32*1024*1024}));
  const rows=timeline(obs,units);
  const counts=a=>Object.fromEntries(Object.entries(Object.groupBy(a,x=>x)).map(([k,v])=>[k,v.length]));
  console.log(JSON.stringify(process.argv.includes('--details')?rows:{
    scope:'HISTORICAL_REFERENCE_ONLY',publicationApproved:false,storedPairs:0,
    sourceDigest:proof.centralDigest,unitDigest:proof.detailsSha256,observations:obs.length,
    next:counts(rows.map(r=>r.next)),checks:counts(rows.flatMap(r=>r.checks)),
    lastUniqueSegment:counts(rows.map(r=>r.history.at(-1)?.segment??'NONE')),
    prioritized:counts(rows.filter(r=>!r.checks.length).map(r=>r.history.at(-1).segment)),
    detailsSha256:digest(rows)
  },null,2));
}
