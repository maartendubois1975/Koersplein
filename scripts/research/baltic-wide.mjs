import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {compareClose,compareAuction} from './gcf-close.mjs';
// Offline comparison only. The last transaction is not an official close.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {markets,listings,session,clean} from '../history/providers/baltic-session.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {preflight} from './business-rights.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const base='https://nasdaqbaltic.com/statistics/en/';
function decode(data,proof,url){
  if(typeof data!=='string'||!data.length||data.length>8000000||proof?.url!==url)
    throw Error('BALTIC_SOURCE');
  const bytes=Buffer.from(data,'base64');
  if(bytes.toString('base64')!==data||hash(bytes)!==proof.sha256) throw Error('BALTIC_BYTES');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}

export function balticBatch(date,bytes,record,now){
  return inspectBaltic(date,bytes,record,mic=>closedWindow(mic,now).includes(date));
}

export function replayBaltic(date,bytes,record,now){
  return inspectBaltic(date,bytes,record,mic=>date>='2026-12-21'&&sessionCalendar(mic,date).open&&
    date<=latestClosedSession(mic,now));
}

function inspectBaltic(date,bytes,record,eligible){
  if(!Buffer.isBuffer(bytes)||bytes.length>64000000||record?.session!==date||
    hash(bytes)!==record.sha256) throw Error('BALTIC_PACKET');
  let packet;
  try{packet=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}
  catch{throw Error('BALTIC_FORMAT');}
  const list=decode(packet.list,record.list,base+'shares?date='+date);
  // A shared ISIN can have distinct trading lines in different cities.
  const rows=[],seen=new Set();
  for(const [tr] of list.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
    if(!tr.includes('compname')) continue;
    const [row]=listings(tr,date);
    const key=row.mic+':'+row.isin;
    if(seen.has(key)||!isValidIsin(row.isin)) throw Error('BALTIC_LIST');
    seen.add(key);
    rows.push(row);
  }
  if(!rows.length) throw Error('BALTIC_LIST');
  if(!Array.isArray(packet.pages)||!Array.isArray(record.pages)||packet.pages.length!==record.pages.length)
    throw Error('BALTIC_COUNT');
  const pages=new Map();
  for(const [i,data] of packet.pages.entries()){
    const proof=record.pages[i],isin=proof?.isin;
    const key=proof?.mic+':'+isin;
    if(!seen.has(key)||pages.has(key)||!isValidIsin(isin)) throw Error('BALTIC_PAGE');
    pages.set(key,decode(data,proof,base+'instrument/'+isin+'/trading?date='+date));
  }
  // Separate, dated normalized reference. Hash matching permits comparison
  // only. Neither this reference nor a quote can authorize an archive write.
  const books=new Map(),ids=new Set();
  if(packet.books!==undefined||record.booksSha256!==undefined){
    if(!Array.isArray(packet.books)||!packet.books.length||
       hash(JSON.stringify(packet.books))!==record.booksSha256)throw Error('BALTIC_BOOK_HASH');
    for(const ref of packet.books){
      const id=ref?.mic+':'+ref?.isin;
      if(!seen.has(id)||ref.date!==date||typeof ref.book!=='string'||!/^TX[0-9]{1,12}$/.test(ref.book)||
         books.has(id)||ids.has(ref.book))throw Error('BALTIC_BOOK_SCOPE');
      books.set(id,ref);
      ids.add(ref.book);
    }
  }
  const summaries=new Map();
  if(packet.gcf!==undefined){
    if(!Array.isArray(packet.gcf))throw Error('BALTIC_GCF');
    for(const msg of packet.gcf){
      const id=msg?.mic+':'+msg?.isin;
      if(!seen.has(id)||msg.date!==date||summaries.has(id))throw Error('BALTIC_GCF');
      summaries.set(id,msg);
    }
  }
  const result={};
  for(const [mic,city] of Object.values(markets)){
    const subset=rows.filter(r=>r.mic===mic);
    if(!eligible(mic)){
      if(subset.length) throw Error('BALTIC_SESSION');
      continue;
    }
    const raw=readFileSync('data/euronext-'+city.toLowerCase()+'.json');
    const inventory=hash(raw),catalog=JSON.parse(raw);
    if(record.inventories?.[mic]!==inventory||catalog.mic!==mic) throw Error('BALTIC_INVENTORY');
    const product=mic+':day',rights=preflight(mic,product,date);
    if(rights.source!==base+'instrument/{isin}/trading?date={date}') throw Error('BALTIC_PRODUCT');
    const used=new Set();
    const byIsin=new Map(subset.map(row=>[row.isin,row]));
    const known=Map.groupBy(catalog.shares,s=>s.isin);
    function inspectLine(s,extra=false){
      const {isin,symbol,currency}=s;
      const row=byIsin.get(isin);
      let status='MISSING_LIST_ROW',segment=null;
      if(s.mic!==mic||currency!=='EUR'||!isValidIsin(isin)||!symbol||
          (!extra&&known.get(isin).length!==1)||row&&row.symbol!==symbol)
        status='IDENTITY_REVIEW';
      else if(row){
        if(!extra)used.add(isin);
        const page=pages.get(mic+':'+isin);
        status='MISSING_TRADING_PAGE';
        if(page){
          status=session(page,row,date);
          const titles=[...clean(page).matchAll(/market \| (Regulated market|First North(?: Foreign)?) shares /g)];
          if(titles.length!==1||status==='IDENTITY_OR_DATE_MISSING') status='IDENTITY_REVIEW';
          else segment=titles[0][1];
          if(status==='ZERO_TRADES_REPORTED') status='ZERO_VOLUME_REVIEW';
          if(status==='LAST_AND_RANGE_CHECKED') status='OFFICIAL_CLOSE_UNPROVEN';
        }
      }
      const id=mic+':'+isin,message=summaries.get(id),ref=books.get(id);
      if(extra&&segment&&(!ref||ref.segment!==segment||ref.symbol!==symbol||ref.currency!==currency))
        status='BOOK_IDENTITY_REVIEW';
      if(status==='OFFICIAL_CLOSE_UNPROVEN'&&message){
        const line={date,mic,isin,symbol,currency,segment};
        if(ref&&['currency','symbol','segment'].some(k=>ref[k]!==line[k]))
          return {market:mic,mic,isin,symbol,unit:currency,date,segment,status,closeCheck:'BOOK_IDENTITY_REVIEW'};
        const book=ref?.book;
        const closeCheck=compareClose(message,{...line,book},row.last);
        let openCheck;
        if(message.auction!==undefined){
          const matches=[...clean(pages.get(id)).matchAll(/\bOpen (\S+)/g)];
          openCheck=compareAuction(message.auction,{...line,book},matches.length===1?matches[0][1]:null);
        }
        return {market:mic,mic,isin,symbol,unit:currency,date,segment,status,closeCheck,openCheck,book};
      }
      return {market:mic,mic,isin,symbol,unit:currency,date,segment,status};
    }
    const review=catalog.shares.map(s=>inspectLine(s));
    // Keep additional trading lines separate from the approved inventory.
    const outside=subset.filter(row=>!known.has(row.isin)).map(row=>{
      const ref=books.get(mic+':'+row.isin);
      if(!ref||ref.currency!=='EUR'||ref.symbol!==row.symbol||!ref.segment)
        return {market:mic,mic,date,isin:row.isin,status:'BOOK_IDENTITY_REVIEW'};
      return inspectLine({...row,currency:ref.currency},true);
    });
    result[mic+'@'+date]={review,outside,unbound:subset.length-used.size,evidence:{
      product,inventory,sha256:record.sha256,listSha256:record.list.sha256,
      suppliedPages:subset.filter(r=>pages.has(mic+':'+r.isin)).length,
      missingCollection:rights.missing.collect,missingArchive:rights.missing.archive,
      missingModel:rights.missing.model,collectionAuthorized:false,archiveWrite:false,
      publicationApproved:false,modelInput:false}};
  }
  if(!Object.keys(result).length) throw Error('BALTIC_SESSION');
  return result;
}
