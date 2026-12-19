// Private selection report. Never infer archived dates from an issuer observation.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';

const key=r=>JSON.stringify([r.market,r.segment,r.isin,r.unit,r.symbol]);
function index(rows){
  const result=new Map();
  for(const row of rows){
    if(!row.market||!row.isin||!row.unit||result.has(key(row)))
      throw Error('AMBIGUOUS_SELECTION');
    if(row.admitted!==false||row.storedPairs!==0) throw Error('NOT_RESEARCH_ONLY');
    result.set(key(row),row);
  }
  return result;
}

export function selectionDelta(previous,current,lines,priorReport,report){
  if(digest(previous)!==priorReport.detailsSha256||digest(current)!==report.inputs?.[0]||
     digest(lines)!==report.detailsSha256) throw Error('SELECTION_DIGEST');
  const before=index(previous),after=index(current),reviews=index(lines);
  if(before.size!==after.size||reviews.size!==after.size) throw Error('SELECTION_SIZE');
  const changes=[];
  for(const [id,row] of after){
    const prior=before.get(id),review=reviews.get(id);
    if(!prior||!review||prior.lei!==row.lei||prior.name!==row.name||
       JSON.stringify(prior.after)!==JSON.stringify(row.after)) throw Error('SELECTION_DRIFT');
    if(prior.proof){
      if(!row.proof||digest(prior.proof)!==digest(row.proof)) throw Error('REVIEW_CHANGED');
      continue;
    }
    if(!row.proof) continue;
    if(!row.segment||!review.lei||row.proof.lei!==review.lei||row.after.length!==1||row.after[0]!==review.lei||
       row.proof.isin!==row.isin||row.proof.unit!==row.unit||row.proof.market!==row.market||
       row.proof.symbol!==row.symbol) throw Error('UNBOUND_SELECTION');
    changes.push({market:row.market,segment:row.segment,isin:row.isin,unit:row.unit,
      symbol:row.symbol,company:row.name,kind:row.proof.kind,task:review.next,
      newPairs:0,firstNew:null,lastNew:null});
  }
  return changes;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const files=process.argv.slice(2).filter(x=>x!=='--details');
  if(files.length!==5) throw Error('EXPECTED_PREVIOUS_CURRENT_LINES_PRIOR_REPORT_REPORT');
  const changes=selectionDelta(...files.map(file=>JSON.parse(readFileSync(file))));
  const count=field=>Object.fromEntries(Object.entries(Object.groupBy(changes,x=>x[field]))
    .map(([k,v])=>[k,v.length]));
  console.log(JSON.stringify(process.argv.includes('--details')?changes:{
    scope:'RESEARCH_ONLY',publicationApproved:false,markets:count('market'),
    kinds:count('kind'),tasks:count('task'),newPairs:0,detailsSha256:digest(changes)
  },null,2));
}
