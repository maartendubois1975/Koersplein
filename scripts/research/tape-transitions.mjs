// Compare classifications only. An absent print never certifies a no-trade day.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {validateDetail} from './listing-reconciliation.mjs';
import {pendingTapes} from './pending-tapes.mjs';
import {digest} from './verify-session-history.mjs';

export function transitions(market,now,inputs){
  const reports=inputs.map(({detail,summary})=>{
    validateDetail(detail,summary);
    return detail;
  });
  const window=pendingTapes(now,reports).find(w=>w.market===market);
  if(!window||window.pending.length||reports.length!==2) throw Error('INCOMPLETE_WINDOW');
  const [before,after]=window.dates.map(date=>{
    const matches=reports.filter(r=>r.session===date).flatMap(r=>r.markets.filter(m=>m.market===market));
    if(matches.length!==1) throw Error('AMBIGUOUS_MARKET');
    return new Map(matches[0].coverage.map(({listing,status})=>{
      if(!/^[A-Z0-9]{4}:[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(listing)) throw Error('LISTING_KEY');
      return [listing,status];
    }));
  });
  const rows=[...new Set([...before.keys(),...after.keys()])].sort().map(listing=>({
    listing,previous:before.get(listing)??'OUTSIDE_SAMPLE',current:after.get(listing)??'OUTSIDE_SAMPLE'
  }));
  const counts={};
  for(const {previous,current} of rows){
    const key=previous+' -> '+current;
    counts[key]=(counts[key]??0)+1;
  }
  return {rows,summary:{market,dates:window.dates,counts,detailsSha256:digest(rows),
    storedPairs:0,publicationApproved:false,modelInput:false}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [market,stamp,a,b,mode]=process.argv.slice(2);
  const read=file=>JSON.parse(readFileSync(file));
  const result=transitions(market,new Date(stamp),[a,b].map(file=>({
    detail:read(file),summary:read(file+'.summary.json')
  })));
  console.log(JSON.stringify(mode==='--details'?result.rows:result.summary,null,2));
}
