import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validLei} from '../history/issuer-identity.mjs';
import {validIsin} from './nordic-main.mjs';
import {digest} from './verify-session-history.mjs';

export function indexPairs(pairs){
  const result=new Map();
  for(const [isin,lei] of pairs){
    if(!validIsin(isin)||!validLei(lei)) throw Error('INVALID_PAIR');
    if(!result.has(isin)) result.set(isin,new Set());
    result.get(isin).add(lei);
  }
  return result;
}

export function compareIssuers(rows,previous,current){
  const known=Object.groupBy(rows.filter(r=>r.lei),r=>r.isin||r.originalIsin);
  return rows.map(r=>{
    const isin=r.isin||r.originalIsin;
    const before=[...(previous.get(isin)??[])].sort(),after=[...(current.get(isin)??[])].sort();
    const status=!validIsin(isin)?'IDENTIFIER_REVIEW':
      before.length>1||after.length>1?'AMBIGUOUS':
      before[0]!==after[0]?'MAPPING_CHANGED':!after.length?'NO_MAPPING':
      known[isin]?.some(x=>x.lei!==after[0])?'CONFLICT':
      r.lei?'CORROBORATED':known[isin]?'KNOWN_ELSEWHERE':'NEW_LINK';
    return {market:r.market,name:r.name,isin,mic:r.mic,selection:r.selection,
      priorState:r.state,referenceLei:r.lei,before,after,status};
  });
}

export function summarize(rows){
  const markets={};
  for(const r of rows){
    const m=markets[r.market]??={};
    m[r.status]=(m[r.status]??0)+1;
  }
  const unique=status=>new Set(rows.filter(r=>r.status===status).map(r=>r.isin)).size;
  return {markets,uniqueCorroborated:unique('CORROBORATED'),uniqueAdditionalLinks:unique('NEW_LINK'),uniqueConflicts:unique('CONFLICT'),
    detailsSha256:digest(rows),admitted:0,storedPairs:0};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [file,folder]=process.argv.slice(2);
  const refs=JSON.parse(readFileSync(file));
  if(digest(refs)!==JSON.parse(readFileSync('research/admission/2026-12-16/firds-selection.json')).sha256)
    throw Error('REFERENCE_CHANGED');
  const input=JSON.stringify([...new Set(refs.map(r=>r.isin||r.originalIsin).filter(validIsin))]);
  const load=(name,day)=>indexPairs(JSON.parse(execFileSync('python3',
    ['scripts/research/isin-map.py',join(folder,name),day],{input})));
  const rows=compareIssuers(refs,load('previous.zip','2026-12-15'),load('mapping.zip','2026-12-16'));
  console.log(JSON.stringify(process.argv.includes('--details')?rows:summarize(rows),null,2));
}
