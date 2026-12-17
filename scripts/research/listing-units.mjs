// Dated metadata only. Never use a ticker or a settlement currency to join prices.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {vehicle} from './central-screen.mjs';

const read=file=>JSON.parse(readFileSync(file));
const key=r=>r.mic+'/'+r.isin;
export function unit(mic,code){
  const allowed={XLON:['GBP','GBX','USD','EUR','JPY'],XSWX:['CHF','EUR','USD']};
  if(!allowed[mic]?.includes(code)) throw Error('UNSUPPORTED_UNIT');
  return {quoteUnit:code,currency:code==='GBX'?'GBP':code,unitsPerCurrency:code==='GBX'?100:1};
}
export function inspect(catalog,entities,tasks){
  const {mic,shares,retrievedAt}=catalog;
  if(new Set(shares.map(key)).size!==shares.length) throw Error('DUPLICATE');
  return shares.map(s=>{
    if(s.mic!==mic||!isValidIsin(s.isin)||!s.symbol) throw Error('BAD_ID');
    const matches=entities[key(s)]??[];
    const e=matches.length===1?matches[0]:null;
    const task=tasks[key(s)]??[];
    const reason=[];
    if(!e) reason.push(matches.length?'AMBIGUOUS_ENTITY':'NO_ENTITY_IN_BATCH');
    else {
      if(e.symbol!==s.symbol||e.currency!==s.currency||e.market!==mic) reason.push('CATALOG_CONFLICT');
      if(e.registry!=='REGISTRY_MATCH') reason.push('CHECK_REGISTRY');
      if(vehicle(e.legalName)||vehicle(s.name)) reason.push('CHECK_COMPANY_TYPE');
      if(task.length!==1||task[0].lei!==e.lei||task[0].symbol!==s.symbol) reason.push('CHECK_TASK');
      else if(task[0].task!=='CHECK_VENUE') reason.push(task[0].task);
    }
    if(mic==='XSWX'&&/^\d+$/.test(s.symbol)) reason.push('CHECK_SIX_SYMBOL');
    if(mic==='XLON'&&s.identitySource!==catalog.sourceUrl) reason.push('CHECK_SOURCE');
    return {mic,isin:s.isin,catalogSymbol:s.symbol,asOf:retrievedAt,source:catalog.sourceUrl??catalog.source,
      lei:e?.lei??null,issuer:e?.legalName??null,...unit(mic,s.currency),
      checks:[...new Set(reason)],next:reason.length?'REVIEW':'CHECK_SEGMENT_AND_PRIMARY',
      admitted:false,storedPairs:0};
  });
}
// Only evidence of previously checked observations, never an archived bar.
export function swissCoverage(rows,six){
  const dates=new Set(six.observedDates);
  const result=[];
  for(const r of rows){
    if(r.mic!=='XSWX'||r.quoteUnit!=='CHF'||!Object.hasOwn(six.history,r.isin)) continue;
    const [checked,first,last]=six.history[r.isin];
    if(!dates.has(first)||!dates.has(last)||first>last||!Number.isSafeInteger(checked)||
      checked<1||checked>six.observedDates.filter(d=>d>=first&&d<=last).length)
      throw Error('BAD_COVERAGE');
    r.referenceOnly={checked,first,last,issuerLabel:six.issuerLabels[r.isin]??null};
    result.push(r);
  }
  const days=result.map(r=>r.referenceOnly);
  return {listings:days.length,checked:days.reduce((n,d)=>n+d.checked,0),
    withLabel:days.filter(d=>d.issuerLabel).length,
    first:days.map(d=>d.first).sort()[0]??null,last:days.map(d=>d.last).sort().at(-1)??null};
}
export function germanReview(lines,catalog){
  const issuers=Object.groupBy(catalog.shares,r=>r.isin);
  return lines.filter(l=>l.market==='XETR'&&l.next==='CHECK_ACTIVITY_AND_PRIMARY').map(l=>{
    const records=issuers[l.isin]??[];
    const r=records[0];
    if(records.length!==1||r.mic!==l.mic||r.issuerId!=='LEI:'+l.lei||
       r.symbol!==l.symbol||!r.segment||r.segment!==l.issuerSegment) throw Error('ISSUER_CHANGED');
    const activity=r.operatingCompanyStatus==='VERIFIED_OPERATING'&&/^https:\/\//.test(r.operatingCompanyEvidence);
    const primary=r.primaryListingStatus==='VERIFIED_PRIMARY'&&/^https:\/\//.test(r.primaryListingEvidence);
    return {mic:l.mic,isin:l.isin,issuer:r.company,lei:l.lei,symbol:l.symbol,
      segment:r.segment,activitySource:activity?r.operatingCompanyEvidence:null,
      primarySource:primary?r.primaryListingEvidence:null,next:!activity?'CHECK_ACTIVITY':
      !primary?'CHECK_PRIMARY':'REVALIDATE_LISTING_AND_DAILY_SOURCE',admitted:false,storedPairs:0};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [entities,groups,lines]=process.argv.slice(2,5).map(read);
  const root='research/admission/2026-12-';
  const proof=read(root+'17/entity-venues.json');
  const german=read('research/admission/frankfurt/candidate-companies.json');
  if(digest(entities)!==read(root+'16/europe-entity-review.json').detailsSha256||
     digest(groups)!==proof.tasksDigest||digest(lines)!==proof.detailsSha256||
     digest(german)!==proof.issuerDigest) throw Error('INPUT_CHANGED');
  const byId=Object.groupBy(entities,key);
  const tasks=Object.groupBy(groups.flatMap(g=>g.listings.map(r=>({...r,lei:g.lei}))),key);
  const catalogs=['london','zurich'].map(city=>read('data/euronext-'+city+'.json'));
  const rows=[...catalogs.flatMap(c=>inspect(c,byId,tasks)),...germanReview(lines,german)];
  const central=read(root+'14/central-europe.json');
  const swiss=swissCoverage(rows,central.markets.XSWX);
  const count=a=>Object.fromEntries(Object.entries(Object.groupBy(a,x=>x)).map(([k,v])=>[k,v.length]));
  const markets={};
  for(const [mic,list] of Object.entries(Object.groupBy(rows,r=>r.mic))){
    markets[mic]={listings:list.length,units:count(list.flatMap(r=>r.quoteUnit?[r.quoteUnit]:[])),
      checks:count(list.flatMap(r=>r.checks??[])),next:count(list.map(r=>r.next))};
  }
  console.log(JSON.stringify(process.argv.includes('--details')?rows:{
    scope:'DATED_SELECTION_ONLY',publicationApproved:false,storedPairs:0,
    sources:catalogs.map(c=>({mic:c.mic,asOf:c.retrievedAt,sha256:digest(c)})),
    swissReferenceOnly:swiss,centralDigest:digest(central),markets,detailsSha256:digest(rows)
  },null,2));
}
