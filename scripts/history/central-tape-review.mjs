import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createGunzip} from 'node:zlib';
import {Readable} from 'node:stream';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {reference,compare} from '../research/europe-reference.mjs';
import {sessionCalendar,latestClosedSession} from './trading-calendar.mjs';
import {validateCompanyCatalog} from './company-register.mjs';
import {europeAdmissionPlan} from './europe-admission.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const stamp=/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\.\d{9}Z$/;

export function screen(catalog,index) {
  const {mic,shares}=catalog;
  if (!['XWBO','XETR'].includes(mic)||!shares.length||new Set(shares.map(s=>s.isin)).size!==shares.length)
    throw Error('REGISTER');
  return shares.map(s=>{
    const match=compare(mic,s,index);
    const {isin,symbol}=s;
    const identity=s.primaryMic===mic&&s.mic===mic&&s.currency==='EUR'&&
      s.operatingCompanyStatus==='VERIFIED_OPERATING'&&!!s.issuerId&&!!symbol;
    const active=identity&&['VENUE_ONLY','EXACT_PRIMARY_MIC'].includes(match);
    // A T7 reference to a foreign primary MIC never proves local trading.
    const primary=active&&match==='EXACT_PRIMARY_MIC'&&s.primaryListingStatus==='VERIFIED_PRIMARY';
    return {isin,symbol,match,primary,inspect:mic==='XETR'&&active};
  });
}

export async function inspect(lines,date,screened,now=new Date()) {
  if (!sessionCalendar('XETR',date).open||date>latestClosedSession('XETR',now)) throw Error('SESSION');
  const targets=new Map(screened.filter(s=>s.inspect).map(s=>[s.isin,{}]));
  const ids=new Map();
  let excluded=0,matched=0;
  for await (const line of lines) {
    const r=JSON.parse(line);
    const {tradingDateAndTime:t,publicationDateAndTime:p,venueOfExecution:venue,
      transactionIdentificationCode:id,instrumentIdentificationCode:isin,price}=r;
    if (!stamp.test(t)||!stamp.test(p)||!p.startsWith(date+'T')||p<t) throw Error('DATE');
    const item=targets.get(isin);
    if (!item||!t.startsWith(date+'T')||r.tradingSystem!=='CLOB'||!['XETA','XETB'].includes(venue)) {
      excluded++;
      continue;
    }
    matched++;
    const key=venue+':'+id;
    if (ids.has(key)) { ids.get(key).review=item.review=true; continue; }
    ids.set(key,item);
    if (r.rts!==1||r.venueOfPublication!=='XCEF'||r.priceCurrency!=='EUR'||r.priceNotation!=='MONE'||
        !Number.isFinite(price)||price<=0||!Number.isSafeInteger(r.quantity)||r.quantity<=0||
        typeof id!=='string'||!id||r.messageId?.startsWith(venue+isin+'EUR')!==true||
        (r.flags!==undefined&&r.flags!=='ALGO')||Object.keys(r).length!==(r.flags?14:13)||item.venue&&item.venue!==venue) {
      item.review=true;
      continue;
    }
    item.venue=venue;
    for (const side of ['first','last']) {
      const old=item[side];
      if (!old||(side==='first'?t<old.t:t>old.t)) item[side]={t,price};
      else if (t===old.t&&price!==old.price) old.ambiguous=true;
    }
  }
  if (!matched) throw Error('NO_MATCH');
  const counts={},decisions={};
  for (const [isin,item] of targets) {
    const status=item.review||item.first?.ambiguous||item.last?.ambiguous?'REVIEW':
      item.first?'PRINT_PAIR':'MISSING';
    decisions[isin]={status,venue:item.venue};
    counts[status]=(counts[status]||0)+1;
  }
  return {matched,excluded,counts,decisions};
}

export async function run(t7,tape,date) {
  const raw=await readFile(t7), bytes=await readFile(tape);
  const index=reference(raw.toString(),date);
  const contracts=JSON.parse(await readFile('data/company-register-contracts.json')).catalogPreviews;
  const report={date,scope:'RESEARCH_ONLY',referenceSha256:digest(raw),tapeSha256:digest(bytes),
    modelInput:false,publicationApproved:false,storedPairs:0,admitted:0,markets:{}};
  for(const mic of ['XWBO','XETR']) {
    const plan=europeAdmissionPlan.markets.find(m=>m.mic===mic);
    const catalog=validateCompanyCatalog(JSON.parse(await readFile(plan.catalogFile)),contracts[mic]);
    const screened=screen(catalog,index);
    const market=report.markets[mic]={screened,primary:screened.filter(s=>s.primary).length};
    if (mic==='XWBO') { market.blocked='LOCAL_DAY_SOURCE_REQUIRED'; continue; }
    market.source='https://mfs.deutsche-boerse.com/api/download/DETR-posttrade-daily-'+date+'.json.gz';
    const input=Readable.from([bytes]).pipe(createGunzip());
    market.prints=await inspect(createInterface({input,crlfDelay:Infinity}),date,screened);
  }
  return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await run(...process.argv.slice(2))));
