// Private work queue only. Sector labels never prove activity or a primary listing.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {primaryLines} from './primary-lines.mjs';
import {unit} from './listing-units.mjs';

const key=(...fields)=>JSON.stringify(fields.map(v=>v?.trim()||null));
const issuer=(name,r,segment)=>key(name,r['Country of Incorporation'],segment);
const industry=r=>r['ICB Industry']?.trim();
const instrument=r=>key(r.isin,r.symbol,r.unit,r.segment);

export function batch(rows,lines,decisions,{shares,companies}){
  const firms=Object.groupBy(companies,c=>issuer(c['Company Name'],c,c.Market));
  const stock=Object.groupBy(shares,s=>key(s.ISIN,s.TIDM,s['Trading Currency'],s['LSE Market']));
  const trades=Object.groupBy(lines,instrument);
  const review=Object.groupBy(decisions.filter(d=>d.market==='XLON'),instrument);
  const seen=new Set();
  const result=rows.filter(r=>r.market==='XLON').map(r=>{
    const id=instrument(r);
    if(seen.has(id)||stock[id]?.length!==1||trades[id]?.length!==1||review[id]?.length!==1)
      throw Error('BATCH_IDENTITY');
    seen.add(id);
    const [s]=stock[id],[trade]=trades[id],[decision]=review[id];
    if(s['Issuer Name'].trim()!==r.name||r.mic!=='XLON'||r.admitted!==false||
       r.storedPairs!==0||trade.storedPairs!==0||trade.officialDailyPair!==false)
      throw Error('BATCH_CONTEXT');
    const matches=firms[issuer(r.name,s,r.segment)]??[];
    const group=s['ICB Super-Sector Name']?.trim();
    const sector=trade.sector?.trim();
    let queue='REVIEW_ACTIVITY';
    if(r.next!=='VERIFY_ACTIVITY_AND_PRIMARY') queue='EXISTING_DECISION';
    else if(decision.next==='CHECK_LINE_CONTEXT'||trade.status!=='DATED_MATCH'||trade.otherIsins.length)
      queue='LINE_REVIEW';
    else if(matches.length!==1||!r.lei||r.registry!=='REGISTRY_MATCH') queue='ISSUER_REVIEW';
    else if(!industry(s)||industry(s)!==industry(matches[0])||!group||
      group!==matches[0]['ICB Super-Sector']?.trim()||!sector) queue='CLASSIFICATION_REVIEW';
    else if(/^(Closed End Investments|Open End and Miscellaneous Investment Vehicles)$/i.test(sector))
      queue='VEHICLE_REVIEW';
    return {mic:r.mic,isin:r.isin,symbol:r.symbol,segment:r.segment,lei:r.lei,
      ...unit(r.mic,r.unit),queue,next:decision.next,sector:sector||null,
      admitted:false,storedPairs:0};
  });
  if(result.length!==shares.length||result.length!==lines.length||result.length!==Object.keys(review).length)
    throw Error('BATCH_SCOPE');
  return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const report=read('research/admission/2026-12-20/primary-lines.json');
  const rows=read(process.argv[2]),lines=read(process.argv[3]);
  if(digest(rows)!==report.inputs[0]||digest(lines)!==report.inputs[1]) throw Error('INPUT_DRIFT');
  const decisions=primaryLines(rows,lines);
  if(digest(decisions)!==report.detailsSha256) throw Error('DECISION_DRIFT');
  const files=JSON.parse(execFileSync('python3',['scripts/research/lse-reports.py',...process.argv.slice(4,6)],
    {maxBuffer:8000000}));
  const details=batch(rows,lines,decisions,files);
  const counts=list=>Object.fromEntries(Object.entries(Object.groupBy(list,x=>x.queue)).map(([k,v])=>[k,v.length]));
  const segments=Object.fromEntries(Object.entries(Object.groupBy(details,x=>x.segment)).map(([k,v])=>[k,counts(v)]));
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    scope:'RESEARCH_ONLY',asOf:'2026-11-30',selection:report.detailsSha256,collectionAuthorized:false,
    publicationApproved:false,storedPairs:0,lines:details.length,queues:counts(details),segments,
    detailsSha256:digest(details)},null,2));
}
