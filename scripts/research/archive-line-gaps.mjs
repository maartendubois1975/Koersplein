// Price-free reconciliation of approved pairs missing from the wider reference files.
import {pathToFileURL} from 'node:url';
import {wide} from './market-wide-sessions.mjs';
import {checkEurope} from './europe-pair-check.mjs';
import {digest} from './verify-session-history.mjs';

const key=(row,isin)=>JSON.stringify([row.market,row.date,isin]);
export function gaps(archive,broad){
  for(const result of [archive,broad]){
    if(result.summary.newPairs!==0||result.summary.collectionAuthorized!==false||
       digest(result.details)!==result.summary.detailsSha256) throw Error('GAP_SCOPE');
  }
  const groups=Object.groupBy(broad.details,x=>key(x,x.isin));
  const seen=new Set(),details=[],markets={};
  for(const row of archive.details){
    if(row.status!=='VERIFIED') continue;
    const [mic,isin]=row.listing.split(':');
    const id=key(row,row.listing);
    if(!/^[A-Z0-9]{4}:[A-Z0-9]{12}$/.test(row.listing)||seen.has(id)) throw Error('GAP_IDENTITY');
    seen.add(id);
    const totals=markets[row.market]??={verified:0,matched:0,byReason:{}};
    totals.verified++;
    const same=groups[key(row,isin)]??[];
    const exact=same.filter(x=>x.mic===mic);
    const reason=!same.length?'ISIN_ABSENT':!exact.length?'MIC_DIFFERENT':
      exact.length!==1?'AMBIGUOUS':exact[0].symbol!==row.symbol?'SYMBOL_DIFFERENT':
      exact[0].status!=='VERIFIED'?'REPLAY_REVIEW':null;
    if(!reason){totals.matched++;continue;}
    totals.byReason[reason]=(totals.byReason[reason]??0)+1;
    details.push({market:row.market,date:row.date,listing:row.listing,reason,
      action:'CHECK_DATED_LISTING_WITHOUT_REASSIGNMENT'});
  }
  if(broad.details.some(x=>x.status==='VERIFIED'&&!seen.has(key(x,x.mic+':'+x.isin))))
    throw Error('UNMATCHED_BROAD_PAIR');
  return {summary:{scope:'READ_ONLY',markets,pending:details.length,newPairs:0,
    archiveWrite:false,detailsSha256:digest(details)},details};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const now=new Date();
  const result=gaps(await checkEurope(now),await wide(now));
  console.log(JSON.stringify(process.argv.includes('--details')?result.details:result.summary,null,2));
}
