// Private review only. FIRDS issuer requests do not establish a primary listing.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {issuer} from './regional-issuers.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const read=file=>JSON.parse(readFileSync(file));
const unique=values=>[...new Set(values)].sort();

export function organisation(value) {
  if(!/^\d{6}-?\d{4}$/.test(value??'')) return null;
  const digits=String(value).replace('-','');
  if(Number(digits[2])<2) return null;
  const sum=[...digits].reduce((s,d,i)=>{
    const n=Number(d)*(i%2?1:2);
    return s+n-(n>9?9:0);
  },0);
  return sum%10===0?digits:null;
}

export function review(row,records,response,observed) {
  const {isin,lei,local,market}=row;
  const venues=records.filter(v=>v[1]===isin);
  const home=venues.filter(v=>v[0]===local.mic&&v[6]===true);
  if(home.length!==1||home[0][2]!==lei) throw Error('VENUE_CHANGED');
  const other=venues.filter(v=>v[0]!==local.mic);
  const result={market,mic:local.mic,isin,lei,symbol:local.symbol,
    otherVenues:unique(other.map(v=>v[0])),
    otherRequests:unique(other.filter(v=>v[6]===true).map(v=>v[0])),
    issuerConflict:venues.some(v=>v[2]!==lei),
    firstDateReview:Boolean(row.historyReview||local.first&&local.first!==home[0][5]),
    primaryConfirmed:false,activityConfirmed:false,tradingCurrency:null,admitted:false};
  let identity;
  try { identity=issuer(response,isin,observed); }
  catch(error) {
    if(error.message!=='AMBIGUOUS_OR_UNDATED'&&error.message!=='ENTITY_REVIEW') throw error;
    return {...result,issue:error.message};
  }
  if(identity.lei!==lei) return {...result,issue:'LEI_CONFLICT'};
  const {entity,registration}=response.data[0].attributes;
  const number=organisation(entity.registeredAs);
  const legalName=entity.legalName?.name?.trim();
  const verified=entity.jurisdiction==='SE'&&entity.registeredAt?.id==='RA000544'&&
    registration.corroborationLevel==='FULLY_CORROBORATED'&&number&&legalName;
  return {...result,published:identity.published,legalName,
    organisation:verified?number:null,issue:verified?null:'REGISTRY_REVIEW'};
}

export function summary(rows) {
  const groups=Object.groupBy(rows,r=>r.market);
  const markets={};
  for(const [market,list] of Object.entries(groups)) {
    const count=fn=>list.filter(fn).length;
    markets[market]={reviewed:list.length,isinLei:count(r=>r.published),
      registry:count(r=>r.organisation),otherVenues:count(r=>r.otherVenues.length),
      multipleRequests:count(r=>r.otherRequests.length),issuerConflicts:count(r=>r.issuerConflict),
      dateReviews:count(r=>r.firstDateReview)};
  }
  return {markets,admitted:0,storedPairs:0,rowsSha256:hash(JSON.stringify(rows))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [details,folder,zips]=process.argv.slice(2);
  const {rows}=read(details);
  if(hash(JSON.stringify(rows))!==read('research/admission/2026-12-16/swedish-listings.json').rowsSha256)
    throw Error('SELECTION_CHANGED');
  const candidates=rows.filter(r=>r.local&&!r.issue&&r.entity==='ACTIVE_GENERAL');
  const wanted=new Set(candidates.map(r=>r.isin));
  const records=execFileSync('python3',['scripts/research/firds-equities.py',zips],
    {maxBuffer:80000000,encoding:'utf8'}).trim().split('\n').map(x=>JSON.parse(x)).filter(v=>wanted.has(v[1]));
  const reviews=candidates.map(row=>{
    const file=join(folder,row.isin),raw=readFileSync(file);
    const observed=statSync(file).mtime.toISOString();
    return {...review(row,records,JSON.parse(raw),observed),observed,sha256:hash(raw)};
  });
  const numbers=reviews.filter(r=>r.organisation).map(r=>r.organisation);
  if(unique(numbers).length!==numbers.length) throw Error('DUPLICATE_ORGANISATION');
  console.log(JSON.stringify(process.argv.includes('--details')?reviews:summary(reviews),null,2));
}
