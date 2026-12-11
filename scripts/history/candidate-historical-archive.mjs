import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, resolve, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { isTradedOhlcvBar } from '../cloudflare/europe-run-policy.mjs';
import { sessionCalendar, latestClosedSession } from './trading-calendar.mjs';
import { candidateReviewContext } from './archive-candidate-session-reviews.mjs';
import { candidateRetirements, loadCandidateListingBoundaries } from './candidate-listing-history.mjs';
import { sealForwardArchive, openForwardArchive } from './candidate-forward-archive.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader, corroboratedEuronextNoTrade } from './providers/euronext-live.mjs';

export const start = '2026-11-13', end = '2026-12-02', anchor = '2026-11-12';
const scope = 'CANDIDATE_HISTORICAL_EOD_ARCHIVE';
const markets = ['XMIL','XOSL'], digest = x => createHash('sha256').update(x).digest('hex');
const hash = /^[a-f0-9]{64}$/;
const read = file=>fs.readFile(file,'utf8').then(JSON.parse);
const policy = await read(new URL('../../data/candidate-forward-archive.json',import.meta.url));
const root = 'research/admission/historical-backfill/2026-11-13--2026-12-02';
const dayAfter = date => { const d = new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+1); return d.toISOString().slice(0,10); };
export function historicalDates(market) {
  if(!markets.includes(market)||end>=policy.startSession) throw Error('CANDIDATE_HISTORICAL_WINDOW_INVALID');
  const dates=[];
  for(let d=anchor;d<=end;d=dayAfter(d))if(sessionCalendar(market,d).open)dates.push(d);
  if(dates.length!==15||dates[0]!==anchor||dates[1]!==start||dates.at(-1)!==end)throw Error('CANDIDATE_HISTORICAL_CALENDAR_CHANGED '+market);
  return dates;
}
const closing = (row) => Number.isFinite(row?.close)&&row.close>0?row.close:null;
const reference = row=>row?.volume===0 && row.open===null&&row.high===null&&row.low===null&&closing(row)!==null;
const positiveVolume = row=>Number.isSafeInteger(row?.volume)&&row.volume>0;
const priorOfficialClose = row => reference(row)||positiveVolume(row)?closing(row):null;
const state = (status, data={})=>({status,open:null,close:null,openType:null,closeType:null,...data});

export function classifyHistoricalRow({date, row, prior, source, beforeListing=false, retired=false, conflict=false, offBookProof=null}) {
  if(beforeListing||retired)return state('OUTSIDE_VERIFIED_LISTING');
  if(!source?.quote?.identityMatch)return state('SOURCE_UNVERIFIED');
  if(conflict) {
    if(offBookProof && row?.date===date && positiveVolume(row) && closing(row)!==null &&
       row.open===null&&row.high===null&&row.low===null) {
      const open=priorOfficialClose(prior);
      return state('OFF_BOOK_ONLY_REFERENCE',{open,close:row.close,
        openType:open===null?null:'PREVIOUS_OFFICIAL_CLOSE_REFERENCE',closeType:'EXCHANGE_REPORTED_CLOSE',
        volume:row.volume,offBookProof});
    }
    return state('REVIEW_CONFLICT');
  }
  if(!row||row.date!==date)return state('SESSION_MISSING');
  if(isTradedOhlcvBar(row))return state('EXCHANGE_REPORTED_OHLC',{open:row.open,close:row.close,
    openType:'EXCHANGE_REPORTED_OPEN',closeType:'EXCHANGE_REPORTED_CLOSE',volume:row.volume});
  if(reference(row)){
    const priorClose=priorOfficialClose(prior);
    const verified=validSessionDate(source.quote.valuationDate) && source.quote.valuationDate>=date &&
      corroboratedEuronextNoTrade(source.quote,row,date,source.observedAt) &&
      !source.rows.some(candidate=>candidate.volume>0 && candidate.date>source.quote.lastTradeDate);
    return state(verified?'NO_TRADES_CORROBORATED':'REFERENCE_ONLY',{open:priorClose,close:row.close,
      openType:priorClose===null?null:'PREVIOUS_OFFICIAL_CLOSE_REFERENCE',closeType:'EXCHANGE_REFERENCE',volume:0});
  }
  if(closing(row)!==null&&Number.isSafeInteger(row.volume)&&row.volume>0)return state('EXCHANGE_CLOSE_ONLY',{
    close:row.close,closeType:'EXCHANGE_REPORTED_CLOSE',volume:row.volume});
  return state('SESSION_UNVERIFIED');
}

async function sourceFor(share,input,dates,now){
  const key=share.isin+'-'+share.primaryMic;
  try {
    const [raw,qRaw,meta]=await Promise.all(['.history','.quote'].map(s=>fs.readFile(join(input,key+s),'utf8'))
      .concat(fs.stat(join(input,key+'.quote'))));
    const quote=parseEuronextQuoteHeader(decodeEuronextBody(qRaw),{...share,mic:share.primaryMic});
    if(!quote.identityMatch||quote.currency!==share.currency||meta.mtime>now)throw Error('SOURCE_WRONG_IDENTITY');
    const rows=parseEuronextHistoryRows(decodeEuronextBody(raw));
    if(!rows.length||rows.some(row=>!dates.includes(row.date)))throw Error('SOURCE_OUTSIDE_DATE_SCOPE');
    const byDate=new Map(), conflicts=new Set();
    for(const row of rows){
      if(byDate.has(row.date))conflicts.add(row.date);
      byDate.set(row.date,row);
    }
    return {quote,rows,byDate,conflicts,observedAt:meta.mtime.toISOString(),historySha256:digest(raw),quoteSha256:digest(qRaw)};
  }catch(error){return {error:error.code==='ENOENT'?'SOURCE_FILE_MISSING':/^[A-Z_]{1,60}$/.test(error.message)?error.message:'SOURCE_RESPONSE_INVALID'};}
}

function historicalShards(market){
  const dates=historicalDates(market).slice(1);
  return [dates.slice(0,5),dates.slice(5,10),dates.slice(10)];
}
export function checkedHistoricalArchive(record) {
  const validB64=(value,lo,hi)=>typeof value==='string' && value.length<=Math.ceil(hi/3)*4 &&
    Buffer.from(value,'base64').toString('base64')===value &&
    Buffer.from(value,'base64').length>=lo && Buffer.from(value,'base64').length<=hi;
  if(record?.schemaVersion!==1||record.scope!==scope||!markets.includes(record.market)||
     record.start!==start||record.end!==end||record.publicationApproved!==false||
     !hash.test(record.catalogSha256??'')||!Array.isArray(record.historicalArchives)||
     record.historicalArchives.length!==3)throw Error('CANDIDATE_HISTORICAL_ENVELOPE_INVALID');
  const shards=historicalShards(record.market);
  for(const [i,e] of record.historicalArchives.entries()){
    if(e?.schemaVersion!==1||e.market!==record.market||e.session!==shards[i].at(-1)||
       e.catalogSha256!==record.catalogSha256||e.keyId!==policy.keyId||!hash.test(e.payloadSha256??'')||
       !validB64(e.wrappedKey,384,384)||!validB64(e.iv,12,12)||!validB64(e.tag,16,16)||
       !validB64(e.ciphertext,1,200_000))throw Error('CANDIDATE_HISTORICAL_ENVELOPE_INVALID');
  }
  return record.historicalArchives;
}

export async function buildHistoricalArchive(market,input,{now=new Date()}={}){
  const dates=historicalDates(market);
  if(end>latestClosedSession(market,now))throw Error('CANDIDATE_HISTORICAL_SESSION_FUTURE');
  const {catalog,catalogSha256}=await candidateReviewContext(market,end);
  const boundary=new Map((await loadCandidateListingBoundaries()).events.map(e=>[e.mic+':'+e.isin,e]));
  const retirements=await candidateRetirements(catalog);
  const sessions=dates.slice(1).map(date=>({date,rows:[]}));
  const conflicts=new Map(), offBook=new Map();
  if(market==='XMIL'){
    const file='research/admission/2026-12-03/milan-session-reconciliation.json';
    const raw=await fs.readFile(file,'utf8'), result=JSON.parse(raw);
    if(result.scope!=='MILAN_CANDIDATE_SESSION_RECONCILIATION'||result.market!==market||result.session!==end||result.publicationApproved!==false) {
      throw Error('CANDIDATE_HISTORICAL_OFFBOOK_CONTEXT_INVALID');
    }
    for(const d of result.otherDecisions){
      if(d.status!=='OFF_BOOK_ONLY_NO_EXECUTED_ORDER_BOOK_OHLC')continue;
      if(d.isin!=='IT0005663361'||d.symbol!=='OTO'||!hash.test(d.sourceSha256??'')||d.observedOffBookTrades!==2||
         d.sourceUrl!=='https://www.borsaitaliana.it/borsa/azioni/listino-ufficiale.html?isin=IT0005663361&mic=EXGM&lang=it') {
        throw Error('CANDIDATE_HISTORICAL_OFFBOOK_EVIDENCE_INVALID');
      }
      offBook.set(end+':EXGM:'+d.isin,{reviewFile:file,reviewSha256:digest(raw),sourceSha256:d.sourceSha256});
    }
  }
  for(const date of dates.slice(1)){
    const path='research/admission/daily/'+date+'/'+market+'.json';
    const review=await read(path).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    if(review && review.catalogSha256===catalogSha256 && review.session===date && review.market===market) {
      conflicts.set(date,new Set((review.review?.unresolved??[]).map(r=>r.mic+':'+r.isin)));
    }
  }
  const sources={}, errors={};
  for(const share of catalog.shares){
    const {isin,primaryMic:mic,symbol,currency}=share,key=mic+':'+isin, event=boundary.get(key);
    const source=await sourceFor(share,input,dates,now);
    if(!source.error)sources[key]={historySha256:source.historySha256,quoteSha256:source.quoteSha256,
      observedAt:source.observedAt,sourceUrl:'https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+isin+'-'+mic};
    else errors[source.error]=(errors[source.error]??0)+1;
    for(const session of sessions){
      const date=session.date,previous=dates[dates.indexOf(date)-1];
      const retired=retirements.some(event=>event.effectiveDate<=date&&event.isin===isin&&event.mic===mic);
      const beforeListing=!!event&&date<event.startDate;
      const prior=(!event||previous>=event.startDate)&&!source.conflicts?.has(previous)&&!conflicts.get(previous)?.has(key)?source.byDate?.get(previous):null;
      const row=classifyHistoricalRow({date,row:source.byDate?.get(date),prior,source,beforeListing,retired,
        conflict:source.conflicts?.has(date)||conflicts.get(date)?.has(key),
        offBookProof:source.conflicts?.has(date)?null:offBook.get(date+':'+key)});
      session.rows.push({isin,mic,symbol:retirements.find(event=>event.effectiveDate<=date&&isin===event.successorIsin&&mic===event.mic)?.successorSymbol??symbol,currency,...row});
    }
  }
  if(!Object.keys(sources).length)throw Error('CANDIDATE_HISTORICAL_NO_VERIFIED_SOURCES');
  const coverage=sessions.map(({date,rows})=>{
    const counts={};for(const r of rows)counts[r.status]=(counts[r.status]??0)+1;
    return {date,rows:rows.length,counts,openingValues:rows.filter(r=>r.open!==null).length,closingValues:rows.filter(r=>r.close!==null).length,
      pairs:rows.filter(r=>r.open!==null&&r.close!==null).length};
  });
  const payload={schemaVersion:1,scope,market,start,end,publicationApproved:false,adjusted:false,
    registerPolicy:'CURRENT_REVIEWED_CANDIDATE_CATALOG_REPLAY_WITH_PROVEN_LISTING_BOUNDARIES'};
  const historicalArchives=historicalShards(market).map((days,i)=>sealForwardArchive({
    ...payload,session:days.at(-1),sessions:sessions.filter(s=>days.includes(s.date)),
    ...(i===0?{sources}:{}),
  },catalogSha256));
  const unresolved=sessions.flatMap(({date,rows})=>rows
    .filter(r=>r.status!=='OUTSIDE_VERIFIED_LISTING'&&(r.open===null||r.close===null))
    .map(({isin,mic,symbol,status,open,close})=>({date,isin,mic,symbol,status,missingOpening:open===null,missingClose:close===null})));
  const record={schemaVersion:1,scope,market,start,end,publicationApproved:false,catalogSha256,
    verifiedSources:Object.keys(sources).length,sourceErrors:errors,coverage,unresolved,historicalArchives};
  checkedHistoricalArchive(record);
  return record;
}

async function safePrivateFolder(value) {
  const dir=await fs.realpath(value),checkout=await fs.realpath('.');
  const child=relative(checkout,dir);
  if(!child||(!isAbsolute(child)&&child!=='..'&&!child.startsWith('..'+sep)))throw Error('CANDIDATE_HISTORICAL_INPUT_OR_OUTPUT_MUST_BE_PRIVATE');
  return dir;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [command,...args]=process.argv.slice(2);
  if(command==='build'&&args.length===1){
    const input=await safePrivateFolder(args[0]);
    await fs.mkdir(root,{recursive:true});
    for(const market of markets){
      const record=await buildHistoricalArchive(market,input);
      await fs.writeFile(join(root,market+'.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
      const {historicalArchives,...summary}=record;
      console.log(JSON.stringify(summary));
    }
  }else if(command==='restore'&&args.length===3){
    const [recordFile,keyFile,output]=args;
    const record=await read(recordFile);
    await safePrivateFolder(resolve(output,'..'));
    const shardDates=historicalShards(record.market), key=await fs.readFile(keyFile);
    const decoded=checkedHistoricalArchive(record).map((envelope,i)=>{
      const value=openForwardArchive(envelope,key);
      if(value.scope!==scope||value.market!==record.market||value.start!==start||value.end!==end||
         value.session!==shardDates[i].at(-1)||value.publicationApproved!==false||value.adjusted!==false||
         JSON.stringify(value.sessions.map(s=>s.date))!==JSON.stringify(shardDates[i])||
         Boolean(value.sources)!==(i===0))throw Error('CANDIDATE_HISTORICAL_RESTORE_CONTEXT_MISMATCH');
      return value;
    });
    const restored={...decoded[0],session:end,sessions:decoded.flatMap(d=>d.sessions)};
    await fs.writeFile(output,JSON.stringify(restored,null,2)+'\n',{flag:'wx',mode:0o600});
  }else throw Error('Usage: candidate-historical-archive.mjs build PRIVATE_INPUT_DIR | restore RECORD PRIVATE_KEY PRIVATE_OUTPUT');
}
