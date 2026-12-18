// Trading statistics can confirm an identity, never a daily bar or a succession.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';

export function checkLines(rows,{month,year}){
  const monthly=Object.groupBy(month,x=>x.symbol);
  const yearly=Object.groupBy(year,x=>x.symbol);
  const london=rows.filter(r=>r.market==='XLON');
  const lines=Object.groupBy(london,r=>r.symbol);
  return london.map(r=>{
    const latest=monthly[r.symbol]??[],annual=yearly[r.symbol]??[];
    const same=x=>x.isin===r.isin&&x.market===r.segment&&x.issuer===r.name;
    const exact=latest.filter(same);
    const otherIsins=[...new Set([...annual,...latest,...lines[r.symbol]]
      .map(x=>x.isin).filter(x=>x&&x!==r.isin))].sort();
    const status=!latest.length?'MONTH_ABSENT':!exact.length?'IDENTITY_REVIEW':
      latest.length!==1||lines[r.symbol].length!==1?'AMBIGUOUS_LINE':
      !annual.some(same)?'YEAR_REVIEW':'DATED_MATCH';
    const task=r.next==='CHECK_DAILY_SOURCE'&&status!=='DATED_MATCH'?'CHECK_TRADING_LINE':r.next;
    return {isin:r.isin,symbol:r.symbol,unit:r.unit,segment:r.segment,task,
      status,sector:status==='DATED_MATCH'?exact[0].sector:null,otherIsins,
      annualMatches:annual.filter(same).length,joinByTicker:false,
      officialDailyPair:false,storedPairs:0};
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const rows=read(process.argv[2]);
  if(digest(rows)!==read('research/admission/2026-12-18/issuer-activities.json').detailsSha256)
    throw Error('ACTIVITIES_CHANGED');
  const data=JSON.parse(execFileSync('python3',['scripts/research/lse-trading-reference.py',process.argv[3]]));
  const result=checkLines(rows,data);
  const summary=a=>({lines:a.length,otherIsins:a.filter(r=>r.otherIsins.length).length,
    repeatedAnnualMatches:a.filter(r=>r.annualMatches>1).length,
    status:Object.fromEntries(Object.entries(Object.groupBy(a,r=>r.status)).map(([k,v])=>[k,v.length]))});
  console.log(JSON.stringify(process.argv.includes('--details')?result:{
    scope:'IDENTITY_ONLY',publicationApproved:false,storedPairs:0,all:summary(result),
    heldForTradingLine:summary(result.filter(r=>r.task==='CHECK_TRADING_LINE')),
    candidates:summary(result.filter(r=>r.task==='CHECK_DAILY_SOURCE')),detailsSha256:digest(result)
  },null,2));
}
