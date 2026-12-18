import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {indexPairs,compareIssuers} from './europe-issuer-map.mjs';
import {registration} from './europe-entity-review.mjs';
import {digest} from './verify-session-history.mjs';
import {validIsin} from './nordic-main.mjs';

const read=p=>JSON.parse(readFileSync(p));
const cutoff=Date.parse('2026-12-18T00:00:00Z');
export function join(rows,before,after,entities){
  const links=compareIssuers(rows,before,after);
  return links.map(({status,before,after},i)=>{
    const row=rows[i];
    const stable=['CORROBORATED','KNOWN_ELSEWHERE','NEW_LINK'].includes(status);
    const entity=stable?entities[after[0]]:null;
    const registry=stable?registration(entity,after[0],cutoff):'UNRESOLVED';
    const checks=row.checks.filter(c=>!['NEW_TO_CATALOG','ISSUER_ID','NO_ENTITY_IN_BATCH'].includes(c));
    const next=registry!=='REGISTRY_MATCH'?'VERIFY_ISSUER':
      checks.length?'REVIEW_LISTING':'VERIFY_ACTIVITY_AND_PRIMARY';
    return {...row,status,before,after,registry,legalName:entity?.name??null,
      jurisdiction:entity?.jurisdiction??null,next,admitted:false,storedPairs:0};
  });
}
export function inputs(london,six){
  return [...london.rows.map(r=>({market:'XLON',mic:'XLON',isin:r.isin,symbol:r.symbol,
    unit:r.quoteUnit,segment:r.market,lei:r.lei,name:r.issuer,checks:r.checks,
    recent:r.start?.endsWith('/2026')===true,additional:r.checks.includes('NEW_TO_CATALOG')})),
    ...six.map(r=>({market:'XSWX',mic:r.mic,isin:r.isin,unit:r.unit,lei:r.lei,
      segment:r.history.at(-1)?.segment??null,name:r.history.at(-1)?.issuer??null,
      checks:r.checks,additional:r.checks.includes('OUTSIDE_CATALOG_OR_UNIT')}))];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [l,s,prev,current,gold]=process.argv.slice(2);
  const london=read(l),six=read(s);
  for(const [name,data] of [['lse',london],['six',six]])
    if(digest(data)!==read('research/admission/2026-12-18/'+name+'-segments.json').detailsSha256)
      throw Error('SOURCE_CHANGED');
  const rows=inputs(london,six);
  const keys=[...new Set(rows.map(r=>r.isin).filter(validIsin))];
  const load=(file,date)=>indexPairs(JSON.parse(execFileSync('python3',
    ['scripts/research/isin-map.py',file,date],{input:JSON.stringify(keys)})));
  const before=load(prev,'2026-12-16'),after=load(current,'2026-12-17');
  const wanted=[...new Set([...after.values()].flatMap(set=>[...set]))];
  const entities=JSON.parse(execFileSync('python3',['scripts/research/gleif-entities.py',gold,'2026-12-18'],
    {input:JSON.stringify(wanted),maxBuffer:8000000}));
  const result=join(rows,before,after,entities);
  const count=(list,k)=>Object.fromEntries(Object.entries(Object.groupBy(list,x=>x[k])).map(([k,v])=>[k,v.length]));
  const summarize=list=>({lines:list.length,uniqueIsins:new Set(list.map(r=>r.isin)).size,
    registryIssuers:new Set(list.filter(r=>r.registry==='REGISTRY_MATCH').map(r=>r.after[0])).size,
    mapping:count(list,'status'),registry:count(list,'registry'),next:count(list,'next')});
  const markets={};
  for(const [m,list] of Object.entries(Object.groupBy(result,r=>r.market))){
    markets[m]={all:summarize(list),additional:summarize(list.filter(r=>r.additional))};
    if(m==='XLON') markets[m].recent=summarize(list.filter(r=>r.recent));
  }
  const report={
    scope:'ISSUER_IDENTITY_ONLY',publicationApproved:false,storedPairs:0,markets,detailsSha256:digest(result)
  };
  console.log(JSON.stringify(process.argv.includes('--details')?{report,result}:report,null,2));
}
