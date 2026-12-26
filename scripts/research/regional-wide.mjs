import {lineStatus} from './adriatic-replay.mjs';
import {mediterraneanRows} from './mediterranean-wide.mjs';
import {southernRows} from './southern-wide.mjs';
// Offline, price-free reconciliation. A matching sidecar is not a licence.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {preflight} from './business-rights.mjs';
import {checkDay} from '../history/regional-day-review.mjs';
import {regionalList} from './southeast.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';
import {centralRows} from './central-wide.mjs';
const catalogs={XMAL:'malta',XATH:'athens',XMAD:'madrid',XBUL:'sofia',XWAR:'warsaw',XSWX:'zurich',XZAG:'zagreb',XLJU:'ljubljana'};
const hash=b=>createHash('sha256').update(b).digest('hex');
export function regionalSheet(mic,date,bytes,record,now,batch={}){
  if(!Object.hasOwn(catalogs,mic)||!closedWindow(mic,now).includes(date)) throw Error('REGIONAL_DATE');
  return validateRegional(mic,date,bytes,record,now,batch);
}

// Offline replay only. Keep the two-day limit on the live review entry point.
export function replayRegional(mic,date,bytes,record,now,batch={}){
  if(!Object.hasOwn(catalogs,mic)||date<'2026-12-21'||!sessionCalendar(mic,date).open||
     date>latestClosedSession(mic,now)) throw Error('REPLAY_DATE');
  return validateRegional(mic,date,bytes,record,now,batch);
}

function validateRegional(mic,date,bytes,record,now,batch){
  const product=mic+':day',rights=preflight(mic,product,date);
  const source=rights.source.replace('{date}',date)
    .replace('{dd-mm-yyyy}',date.split('-').reverse().join('-'))
    .replace('{year}',date.slice(0,4)).replace('{yyyymm}',date.slice(0,7).replace('-',''));
  if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>8000000||
    record?.market!==mic||record.product!==product||record.source!==source||
    record.session!==date||record.sha256!==hash(bytes)) throw Error('REGIONAL_EVIDENCE');
  const file=readFileSync('data/euronext-'+catalogs[mic]+'.json');
  const inventory=hash(file);
  if(record.inventory!==inventory) throw Error('REGIONAL_CATALOG');
  const {shares}=JSON.parse(file);
  if(shares.some(s=>!isValidIsin(s.isin))) throw Error('REGIONAL_ISIN');
  const {review,unbound,gaps}=mic==='XMAL'||mic==='XATH'
    ?mediterraneanRows(mic,date,bytes,shares,now):mic==='XMAD'||mic==='XBUL'
    ?southernRows(mic,date,bytes,shares,record,source):mic==='XWAR'||mic==='XSWX'
    ?centralRows(mic,date,bytes,shares,now,batch):adriaticRows(mic,date,bytes,shares,now);
  return {review,unbound,evidence:{...(gaps?{gaps}:{}),product,source,inventory,sha256:record.sha256,
    missingCollection:rights.missing.collect,missingArchive:rights.missing.archive,
    missingModel:rights.missing.model,existingForwardRoute:rights.existingForwardRoute,
    collectionAuthorized:false,archiveWrite:false,modelInput:false,publicationApproved:false}};
}

function adriaticRows(mic,date,bytes,shares,now){
  let decisions,rows;
  try{
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    if(raw.split(/\r?\n/).some(line=>line.split(',').some(cell=>cell.includes('"')&&!/^"[^"]*"$/.test(cell))))
      throw Error('CSV_QUOTES');
    ({decisions}=checkDay(raw,mic,date,shares,now));
    rows=regionalList(raw,date,mic,{strict:true,includeSegment:true});
  }catch{throw Error('REGIONAL_INPUT');}
  const review=shares.map(({isin,symbol,currency})=>{
    const line=rows.get(isin),state=decisions[isin];
    const status=state==='CHECKED'?'PAIR_REQUIRES_PROOF':state==='ZERO_REPORTED'?'ZERO_VOLUME_REVIEW':state;
    return {market:mic,mic,isin,symbol,unit:currency,segment:line?.segment??null,date,status};
  });
  const unbound=[...rows.keys()].filter(id=>!Object.hasOwn(decisions,id)).length;
  const catalog=Map.groupBy(shares,s=>s.isin);
  const gaps={};
  for(const [isin,row] of rows){
    const reason=lineStatus(catalog,mic,isin,row);
    gaps[reason]=(gaps[reason]??0)+1;
  }
  return {review,unbound,gaps};
}
