import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {unit} from './listing-units.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {vehicle} from './central-screen.mjs';

const clean=s=>String(s??'').trim();
const issuerKey=(name,country,market)=>JSON.stringify([name,country,market].map(clean));
export function compare({shares,companies},units){
  const issuers=Object.groupBy(companies,r=>issuerKey(r['Company Name'],r['Country of Incorporation'],r.Market));
  const catalog=units.filter(r=>r.mic==='XLON');
  const old=Object.groupBy(catalog,r=>r.isin);
  const current=Object.groupBy(shares,r=>r.ISIN);
  const matches=new Set();
  const rows=shares.map(r=>{
    const isin=r.ISIN,symbol=clean(r.TIDM),market=clean(r['LSE Market']);
    const issuer=clean(r['Issuer Name']),country=clean(r['Country of Incorporation']);
    const currency=unit('XLON',r['Trading Currency']);
    const records=issuers[issuerKey(issuer,country,market)]??[];
    const previous=old[isin]??[];
    const exact=previous.filter(x=>x.catalogSymbol===symbol&&x.quoteUnit===currency.quoteUnit);
    const checks=[];
    if(!isValidIsin(isin)||!symbol||!issuer||!country||!r['Market Segment Code']) checks.push('IDENTITY');
    if(!['MAIN MARKET','AIM'].includes(market)) checks.push('SPECIAL_MARKET');
    if(records.length!==1) checks.push('ISSUER_LIST_REVIEW');
    if(current[isin].length>1) checks.push('MULTIPLE_LINES');
    if(!previous.length) checks.push('NEW_TO_CATALOG');
    else if(exact.length!==1) checks.push('SYMBOL_OR_UNIT');
    else {
      matches.add(exact[0]);
      if(!exact[0].lei||exact[0].next!=='CHECK_SEGMENT_AND_PRIMARY') checks.push('PRIOR_REVIEW');
    }
    if(vehicle(issuer)) checks.push('COMPANY_TYPE');
    return {isin,symbol,market,issuer,country,...currency,segment:r['Market Segment Code'],
      start:r['Start Date'],issuerAdmission:records.length===1?records[0]['Admission Date']:null,
      lei:exact.length===1?exact[0].lei:null,checks,next:checks.length?'REVIEW':'CHECK_ACTIVITY_AND_PRIMARY',
      admitted:false,storedPairs:0};
  });
  const unmatched=catalog.filter(r=>!matches.has(r)).map(r=>({isin:r.isin,symbol:r.catalogSymbol,
    reason:current[r.isin]?'LINE_CHANGED':'ABSENT_FROM_SHARES_REPORT'}));
  return {rows,unmatched};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const units=read(process.argv[2]);
  if(digest(units)!==read('research/admission/2026-12-17/listing-units.json').detailsSha256)
    throw Error('UNITS_CHANGED');
  const report=JSON.parse(execFileSync('python3',['scripts/research/lse-reports.py',...process.argv.slice(3,5)],
    {maxBuffer:8000000}));
  const data=compare(report,units);
  const count=a=>Object.fromEntries(Object.entries(Object.groupBy(a,x=>x)).map(([k,v])=>[k,v.length]));
  const {rows,unmatched}=data;
  console.log(JSON.stringify(process.argv.includes('--details')?data:{
    asOf:'2026-11-30',mic:'XLON',publicationApproved:false,storedPairs:0,
    issuers:report.companies.length,shares:rows.length,uniqueIsins:new Set(rows.map(r=>r.isin)).size,
    markets:count(rows.map(r=>r.market)),checks:count(rows.flatMap(r=>r.checks)),
    pendingActivityAndPrimary:count(rows.filter(r=>!r.checks.length).map(r=>r.market)),
    unmatched:count(unmatched.map(r=>r.reason)),detailsSha256:digest(data)
  },null,2));
}
