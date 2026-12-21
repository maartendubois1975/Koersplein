// Technical line checks only. No issuer screening or price output.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validSessionDate} from '../../daily-session-view.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {inspect} from '../history/central-tape-review.mjs';

const fields=['MIC Code','Instrument Type','Currency','Product Status','Instrument Status',
  'DisableOnBookTrading','ISIN','Mnemonic','First Trading Date','Last Trading Date',
  'Market Segment','Unit of Quotation','Instrument ID'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const counts=rows=>Object.fromEntries(Object.entries(Object.groupBy(rows,x=>x.state)).map(([k,v])=>[k,v.length]));
export function parseT7(bytes,mic,date){
  if(!['XETR','XFRA'].includes(mic)||!validSessionDate(date)) throw Error('T7_CONTEXT');
  const [market,stamp,header,...lines]=bytes.toString('latin1').trimEnd().split(/\r?\n/);
  if(market!=='Market:;'+mic||stamp!=='Date Last Update:;'+date.split('-').reverse().join('.')) throw Error('T7_DATE');
  const names=header.split(';'),positions=fields.map(f=>names.indexOf(f));
  if(positions.some(i=>i<0||names.lastIndexOf(names[i])!==i)) throw Error('T7_SCHEMA');
  const rows=[],seen=new Set();
  for(const line of lines){
    const cells=line.split(';');
    if(cells.length!==names.length) throw Error('T7_WIDTH');
    const [venue,type,currency,product,status,off,isin,symbol,start,end,segment,unit,id]=positions.map(i=>cells[i]);
    if(type!=='CS') continue;
    if(mic!==venue||!id||seen.has(id)) throw Error('T7_LINE');
    seen.add(id);
    let state='REFERENCE_ONLY';
    if(!isValidIsin(isin)||!symbol.trim()||!segment||!/^[A-Z]{3}$/.test(currency)||unit!=='Shares')
      state='IDENTITY_REVIEW';
    else if(!validSessionDate(start)||start>date||end&&(!validSessionDate(end)||end<date)) state='DATE_REVIEW';
    else if(product!=='Active'||status!=='Active'||off!=='N') state='TRADING_STATUS_REVIEW';
    rows.push({mic,isin,symbol,currency,unit,segment,id,start,end,state});
  }
  if(!rows.length) throw Error('T7_EMPTY');
  const index=Map.groupBy(rows,r=>r.isin);
  for(const r of rows) if(index.get(r.isin).length>1&&r.state==='REFERENCE_ONLY') r.state='MULTIPLE_LINES';
  return {mic,date,sha256:hash(bytes),rows};
}

export function changes(before,after){
  if(before.mic!==after.mic||before.date>=after.date) throw Error('T7_ORDER');
  const prior=new Map(before.rows.map(r=>[r.id,r]));
  const delta={added:0,changed:0,unchanged:0};
  for(const r of after.rows){
    const old=prior.get(r.id);
    delta[!old?'added':JSON.stringify(old)===JSON.stringify(r)?'unchanged':'changed']++;
    prior.delete(r.id);
  }
  return {...delta,absent:prior.size};
}

export async function checkPrints(book,lines,date,now){
  if(book.mic!=='XETR'||book.date!==date) throw Error('T7_TAPE_SCOPE');
  const targets=book.rows.filter(r=>r.state==='REFERENCE_ONLY'&&r.currency==='EUR');
  const result=await inspect(lines,date,targets.map(r=>({isin:r.isin,inspect:true})),now);
  return {reference:book.sha256,counts:result.counts,held:book.rows.length-targets.length,storedPairs:0};
}

export function summary(books){
  const [a,b]=books;
  if(books.length!==2||a.mic!=='XETR'||b.mic!=='XFRA'||a.date!==b.date) throw Error('T7_BOOKS');
  const first=new Set(a.rows.filter(r=>isValidIsin(r.isin)).map(r=>r.isin));
  const overlap=new Set(b.rows.filter(r=>first.has(r.isin)).map(r=>r.isin));
  return {date:a.date,sharedIsins:overlap.size,storedPairs:0,publicationApproved:false,modelInput:false,
    markets:books.map(b=>({mic:b.mic,source:b.source,sha256:b.sha256,lines:b.rows.length,states:counts(b.rows)}))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [dir,date]=process.argv.slice(2);
    const books=['XETR','XFRA'].map(mic=>{
      const source=readFileSync(dir+'/'+mic+'.url','utf8').trim();
      const path=mic==='XETR'?['1528','t7-xetr']:['2289108','t7-xfra-BF'];
      const token=source.split('/')[6];
      if(!/^[a-f0-9]{32}$/.test(token)||source!=='https://www.cashmarket.deutsche-boerse.com/resource/blob/'+path[0]+'/'+token+'/data/'+path[1]+'-allTradableInstruments.csv') throw Error('T7_SOURCE');
      return {...parseT7(gunzipSync(readFileSync(dir+'/'+mic+'.csv.gz'),{maxOutputLength:128000000}),mic,date),source};
    });
    console.log(JSON.stringify(summary(books),null,2));
  }catch(e){console.error(/^T7_/.test(e.message)?e.message:'T7_INVALID');process.exitCode=1;}
}
