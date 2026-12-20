// Internal, price-free diagnostics only. Never infer an official bar or a no-trade day.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {listingIdentity} from '../../daily-session-view.mjs';
import {compare,markets} from './seven-tapes.mjs';
import {validateDetail} from './listing-reconciliation.mjs';
import {pendingTapes} from './pending-tapes.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {csvRow,readTapeZip} from '../audit/audit-euronext-trade-file.mjs';

const cities={XAMS:'amsterdam',XBRU:'brussels',XDUB:'dublin',XLIS:'lisbon',XPAR:'paris',XMIL:'milan',XOSL:'oslo'};
const read=p=>JSON.parse(readFileSync(p));
const counts=rows=>Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r.status)).map(([k,v])=>[k,v.length]));

export function universe(market,date){
  if(!Object.hasOwn(markets,market)) throw Error('MARKET');
  const raw=readFileSync('data/euronext-'+cities[market]+'.json');
  const catalog=JSON.parse(raw),seen=new Set();
  if(catalog.mic!==market) throw Error('CATALOG');
  const lines=catalog.shares.map(s=>{
    const {mic,isin,symbol,storageKey}=listingIdentity(s,market,date);
    if(seen.has(storageKey)) throw Error('DUPLICATE_LINE');
    seen.add(storageKey);
    const segment=s.segment??s.market;
    const valid=!!symbol&&!!segment&&isValidIsin(isin)&&/^[A-Z0-9]{4}$/.test(mic);
    return {mic,isin,symbol,segment,listing:storageKey,valid};
  });
  return {lines,inventory:createHash('sha256').update(raw).digest('hex')};
}

export function reconcile(market,date,previous){
  const {lines,inventory}=universe(market,date);
  const coverage=new Map(previous?.coverage.map(c=>[c.listing,c.status]));
  const observed=new Set([...coverage.keys()].map(k=>k.split(':')[1]));
  const details=lines.map(({listing,valid,isin})=>{
    const status=coverage.get(listing);
    coverage.delete(listing);
    return {listing,status:!valid?'IDENTITY_REVIEW':status??(observed.has(isin)?'OTHER_MIC':previous?'OUTSIDE_SELECTION':'FILE_MISSING')};
  });
  return {details,summary:{market,date,inventory,lines:lines.length,counts:counts(details),
    unmatchedPrevious:coverage.size,zipSha256:previous?.zipSha256??null,csvSha256:previous?.csvSha256??null}};
}

export function inspectTape(lines,market,date){
  const {lines:catalog}=universe(market,date);
  const header=csvRow(lines[1].trim());
  const indexes=['Venue','MifidInstrumentID','MifidCurrency','TradingDateTime'].map(k=>header.indexOf(k));
  if(indexes.includes(-1)) throw Error('SCHEMA');
  const units=new Map();
  for(const line of lines.slice(2)){
    if(!line.trim()) continue;
    const cells=csvRow(line);
    const [mic,isin,unit,time]=indexes.map(i=>cells[i]);
    if(!time?.startsWith(date+'T')) continue;
    const id=mic+':'+isin;
    if(!units.has(id)) units.set(id,new Set());
    units.get(id).add(unit);
  }
  // The observed currency is only a consistency check within this tape.
  const shares=catalog.filter(s=>s.valid).map(s=>{
    const set=units.get(s.listing),unit=set?.values().next().value;
    return {...s,currency:set?.size===1&&/^[A-Z]{3}$/.test(unit)?unit:'!UNVERIFIED'};
  });
  const checked=compare(lines,market,date,shares,[],true);
  const byKey=new Map(checked.coverage.map(c=>[c.listing,c.status]));
  return catalog.map(({listing,valid})=>{
    const status=byKey.get(listing);
    return {listing,status:!valid?'IDENTITY_REVIEW':status==='NO_REFERENCE'?'PRINTS_ONLY':status};
  });
}

export async function batch(now,reports,files={}){
  const windows=pendingTapes(now,reports);
  const sessions=[],pending=new Set(Object.keys(files));
  for(const {market,dates} of windows) for(const date of dates){
    const matched=reports.filter(r=>r.session===date).flatMap(r=>r.markets.filter(m=>m.market===market));
    if(matched.length>1) throw Error('DUPLICATE_REPORT');
    const {summary,details}=reconcile(market,date,matched[0]);
    const key=market+'@'+date;
    if(pending.delete(key)){
      const tape=await readTapeZip(files[key]);
      if(!matched.length||summary.zipSha256!==tape.zipSha256||summary.csvSha256!==tape.csvSha256)
        throw Error('UNBOUND_TAPE');
      const result=inspectTape(tape.lines,market,date);
      summary.fullReplay=counts(result);
      summary.otherMic=counts(result.filter((r,i)=>details[i].status==='OTHER_MIC'));
      summary.additional=counts(result.filter((r,i)=>details[i].status==='OUTSIDE_SELECTION'));
    }
    sessions.push(summary);
  }
  if(pending.size) throw Error('UNUSED_TAPE');
  return {sessions,storedPairs:0,modelInput:false,publicationApproved:false,archiveWrite:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const files={},reports=[];
    for(const arg of process.argv.slice(2)){
      const match=/^([A-Z]{4}@\d{4}-\d\d-\d\d)=(.+)$/.exec(arg);
      if(match){
        if(files[match[1]]) throw Error('DUPLICATE');
        files[match[1]]=match[2];
      }else{
        const detail=read(arg);
        validateDetail(detail,read(arg+'.summary.json'));
        reports.push(detail);
      }
    }
    console.log(JSON.stringify(await batch(new Date(),reports,files),null,2));
  }catch{console.error('EURONEXT_WIDE_FAILED');process.exitCode=1;}
}
