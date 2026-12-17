// Rank manual checks without promoting candidates or discarding alternate listings.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {vehicle} from './central-screen.mjs';
import {digest} from './verify-session-history.mjs';

export function priorities(rows,baseline,history=[]){
  const archive=Object.groupBy(history,h=>h.market+'/'+h.listing);
  const known=new Set(baseline.filter(r=>r.status==='CORROBORATED').map(r=>r.referenceLei));
  const groups=Object.groupBy(rows,r=>r.lei);
  return Object.entries(groups).map(([lei,items])=>{
    if(new Set(items.map(r=>r.registry)).size!==1) throw Error('REGISTRY_CONFLICT');
    const instruments=new Set(items.map(r=>r.isin));
    const listings=items.map(r=>{
      let task='CHECK_ACTIVITY_AND_PRIMARY';
      if(['END_REVIEW','ISSUER_CONFLICT','CHANGE_REVIEW'].includes(r.evidence)) task=r.evidence;
      else if(r.registry!=='REGISTRY_MATCH') task='CHECK_REGISTRY';
      else if(r.selection==='REGISTER') task='EXISTING_REGISTER';
      else if(r.prior==='VEHICLE_REVIEW'||vehicle(r.name??'')||vehicle(r.legalName??'')) task='CHECK_COMPANY_TYPE';
      else if(r.evidence!=='ISSUER_REQUEST') task='CHECK_VENUE';
      else if(!/^[A-Z]{3}$/.test(r.currency??'')||r.prior==='CHECK_NOTIONAL_CURRENCY') task='CHECK_CURRENCY';
      else if(known.has(lei)||items.length!==1) task='CHECK_MULTIPLE_LISTINGS';
      let coverage=null;
      if(r.selection==='REGISTER'){
        const matches=archive[r.market+'/'+r.mic+':'+r.isin]??[];
        const h=matches[0];
        if(matches.length!==1||h.symbol!==r.symbol||!Number.isSafeInteger(h.verified)||h.verified<0)
          throw Error('ARCHIVE_SCOPE');
        coverage={first:h.first,last:h.last,verified:h.verified};
      }
      return {coverage,market:r.market,mic:r.mic,isin:r.isin,symbol:r.symbol,source:r.source,task};
    });
    return {lei,knownIssuer:known.has(lei),instruments:instruments.size,listings};
  });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=file=>JSON.parse(readFileSync(file));
  const [file,base,closed]=process.argv.slice(2);
  const rows=read(file),baseline=read(base);
  const root='research/admission/2026-12-16/';
  if(digest(rows)!==read(root+'europe-entity-review.json').detailsSha256||
    digest(baseline)!==read(root+'europe-issuer-map.json').detailsSha256) throw Error('INPUT_CHANGED');
  const history=read(closed);
  if(digest(history)!==read(root+'closed-session-review.json').rowsSha256) throw Error('ARCHIVE_CHANGED');
  const groups=priorities(rows,baseline,history);
  const existing=groups.flatMap(g=>g.listings).filter(l=>l.coverage);
  const tasks={};
  for(const {listings} of groups) for(const {market,task} of listings){
    const counts=tasks[market]??={};
    counts[task]=(counts[task]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?groups:{
    registered:existing.length,verifiedPairs:existing.reduce((n,l)=>n+l.coverage.verified,0),
    groups:groups.length,alreadyKnown:groups.filter(g=>g.knownIssuer).length,
    multipleInstruments:groups.filter(g=>g.instruments>1).length,tasks,detailsSha256:digest(groups)
  },null,2));
}
