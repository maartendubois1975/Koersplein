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
  const result={};
  for(const [mic,city] of Object.values(markets)){
    const subset=rows.filter(r=>r.mic===mic);
    if(!closedWindow(mic,now).includes(date)){
      if(subset.length) throw Error('BALTIC_SESSION');
      continue;
    }
    const raw=readFileSync('data/euronext-'+city.toLowerCase()+'.json');
    const inventory=hash(raw),catalog=JSON.parse(raw);
    if(record.inventories?.[mic]!==inventory||catalog.mic!==mic) throw Error('BALTIC_INVENTORY');
    const product=mic+':day',rights=preflight(mic,product,date);
    if(rights.source!==base+'instrument/{isin}/trading?date={date}') throw Error('BALTIC_PRODUCT');
    const used=new Set();
    const review=catalog.shares.map(s=>{
      const {isin,symbol,currency}=s;
      const row=subset.find(r=>r.isin===isin);
      let status='MISSING_LIST_ROW',segment=null;
      if(s.mic!==mic||currency!=='EUR'||!isValidIsin(isin)||!symbol||
          catalog.shares.filter(x=>x.isin===isin).length!==1||row&&row.symbol!==symbol)
        status='IDENTITY_REVIEW';
      else if(row){
        used.add(isin);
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
      return {market:mic,mic,isin,symbol,unit:currency,date,segment,status};
    });
    result[mic+'@'+date]={review,unbound:subset.length-used.size,evidence:{
      product,inventory,sha256:record.sha256,listSha256:record.list.sha256,
      suppliedPages:subset.filter(r=>pages.has(mic+':'+r.isin)).length,
      missingCollection:rights.missing.collect,missingArchive:rights.missing.archive,
      missingModel:rights.missing.model,collectionAuthorized:false,archiveWrite:false,
      publicationApproved:false,modelInput:false}};
  }
  if(!Object.keys(result).length) throw Error('BALTIC_SESSION');
  return result;
}
