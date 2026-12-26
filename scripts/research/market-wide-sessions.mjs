import {pragueSheet} from './prague-wide.mjs';
// Technical coverage before company selection. No network, price output or writes.
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {listingIdentity,validSessionDate} from '../../daily-session-view.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {checkEurope} from './europe-pair-check.mjs';
import {currencies,inspectWide} from './nordic-wide.mjs';
import {balticBatch} from './baltic-wide.mjs';
import {regionalSheet} from './regional-wide.mjs';
import {products,preflight} from './business-rights.mjs';
import {digest} from './verify-session-history.mjs';

const read=p=>JSON.parse(readFileSync(p));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const counts=list=>Object.fromEntries(Object.entries(Object.groupBy(list,x=>x.status))
  .map(([k,v])=>[k,v.length]));
const key=(mic,isin)=>JSON.stringify([mic,isin]);

export function reconcileSheet(catalog,date,sheet,verified,history){
  const market=catalog.mic;
  if(!validSessionDate(date)||sheet&&(sheet.market!==market||sheet.session!==date))
    throw Error('SHEET_CONTEXT');
  const index=Object.groupBy(sheet?Object.values(sheet.results):[],r=>key(r.mic,r.isin));
  const checked=Object.groupBy(verified,r=>r.listing);
  const seen=new Set();
  return catalog.shares.map(share=>{
    const {mic,isin,symbol,storageKey}=listingIdentity(share,market,date);
    const id=key(mic,isin);
    if(seen.has(id)) throw Error('DUPLICATE_LINE');
    seen.add(id);
    const matches=index[id]??[],proof=checked[storageKey]??[];
    const unit=share.currency??null;
    const result={market,date,mic,isin,symbol,segment:share.segment??share.market??null,unit};
    const end=status=>({...result,status});
    if(!isValidIsin(isin)||!symbol||!/^[A-Z0-9]{4}$/.test(mic)) return end('IDENTITY_REVIEW');
    if(!sheet) return end('NO_LOCAL_SHEET');
    if(matches.length>1||proof.length>1) return end('AMBIGUOUS');
    if(!matches.length) return end('NO_SHEET_ROW');
    const [row]=matches,[audit]=proof;
    if(row.symbol!==symbol) return end('SYMBOL_REVIEW');
    if(!audit) return end('OUTSIDE_ARCHIVE_CHECK');
    if(audit.market!==market||audit.date!==date||audit.symbol!==symbol) return end('CONTEXT_REVIEW');
    if(audit.status!=='VERIFIED') return end(audit.status);
    const archive=history(storageKey);
    const instrument=archive?.instrument;
    if(instrument?.mic!==mic||instrument?.isin!==isin||!/^[A-Z]{3}$/.test(instrument.currency)||
       unit&&unit!==instrument.currency) return end('UNIT_OR_IDENTITY_REVIEW');
    result.unit=instrument.currency;
    const bars=archive.bars.filter(b=>b.date===date);
    if(row.status!=='TRADED'||row.bar?.date!==date||bars.length!==1||
      !['open','close'].every(k=>Number.isFinite(row.bar[k])&&row.bar[k]>0&&row.bar[k]===bars[0][k])||
      !Number.isSafeInteger(row.bar.volume)||row.bar.volume<=0||row.bar.volume!==bars[0].volume)
      return end('PAIR_REVIEW');
    return end('VERIFIED');
  });
}

export function pragueStatuses(catalog,window,date,inventoryHash){
  if(window.inventorySha256!==inventoryHash||window.mic!=='XPRA'||catalog.mic!=='XPRA'||
    window.storedPairs!==0||window.modelInput!==false||window.publicationApproved!==false)
    throw Error('PSE_CONTEXT');
  const i=window.sources.findIndex(s=>s.session===date);
  if(i<0) return null;
  const source=window.sources[i];
  if(!validSessionDate(date)||window.sources.filter(s=>s.session===date).length!==1||
    source.source!=='https://ftp.pse.cz/results.ak/pl'+date.replaceAll('-','').slice(2)+'.zip'||
    !/^[a-f0-9]{64}$/.test(source.sha256)||window.listings.length!==catalog.shares.length)
    throw Error('PSE_SOURCE');
  return catalog.shares.map(s=>{
    const found=window.listings.filter(x=>x.isin===s.isin&&x.segment===s.segment);
    if(found.length!==1||s.mic!=='XPRA'||s.currency!=='CZK'||!s.symbol||!isValidIsin(s.isin))
      throw Error('PSE_IDENTITY');
    const status=found[0].sessions[i];
    if(!['MISSING_ROW','CONFLICT','ZERO_VOLUME_REVIEW','TRADE_DATE_OR_COUNT_REVIEW',
      'MATCH_PENDING_ADMISSION','MISSING_PRICE'].includes(status)) throw Error('PSE_STATUS');
    return {market:'XPRA',mic:s.mic,isin:s.isin,symbol:s.symbol,segment:s.segment,
      unit:s.currency,date,status};
  });
}

export async function wide(now,inputs={},regional={}){
  const baltic={},batch={};
  for(const [id,packet] of Object.entries(regional)){
    if(!id.startsWith('BALT@')) continue;
    Object.assign(baltic,balticBatch(id.slice(5),packet.bytes,packet.record,now));
  }
  const pending=new Set(Object.keys(regional).filter(id=>!id.startsWith('BALT@')));
  for(const id of Object.keys(baltic)){
    if(pending.has(id)) throw Error('DUPLICATE_INPUT');
    pending.add(id);
  }
  if(Object.keys(inputs).some(m=>!Object.hasOwn(currencies,m)||!Buffer.isBuffer(inputs[m]))) throw Error('INPUT_SCOPE');
  const audit=await checkEurope(now);
  if(digest(audit.details)!==audit.summary.detailsSha256) throw Error('AUDIT_DRIFT');
  const markets={},details=[];
  for(const name of readdirSync('data').filter(n=>/^euronext-[a-z]+\.json$/.test(n)).sort()){
    const file='data/'+name,catalog=read(file),mic=catalog.mic;
    const plan=audit.summary.markets[mic];
    if(!plan||markets[mic]) throw Error('CATALOG_SCOPE');
    const nordic=Object.hasOwn(currencies,mic)?inspectWide(mic,inputs[mic]??Buffer.from('[]'),now):null;
    const inventory=nordic?.inventory??sha(file);
    const sessions=plan.sessions.map(({session:date,archiveRightsConfirmed})=>{
      const path='data/daily-sessions/'+mic+'/'+date+'.json';
      const sheet=plan.operationalRegister&&existsSync(path)?read(path):null;
      const verified=audit.details.filter(x=>x.market===mic&&x.date===date);
      const window=mic==='XPRA'?read('research/admission/2026-12-19/prague-window.json'):null;
      const day=nordic?.sessions.find(x=>x.date===date);
      const id=mic+'@'+date;
      const packet=Object.hasOwn(regional,id)?regional[id]:null;
      const local=packet&&window?pragueSheet(date,packet,now,catalog,inventory,window):packet?regionalSheet(mic,date,packet.bytes,packet.record,now,batch):baltic[id];
      if(local) pending.delete(id);
      const rows=local?.review??day?.review??(window&&pragueStatuses(catalog,window,date,inventory))??
        reconcileSheet(catalog,date,sheet,verified,k=>read('data/history/'+k+'.json'));
      if(nordic&&!day) throw Error('NORDIC_DAY');
      if(nordic&&!day.supplied) for(const row of rows) if(row.status==='MISSING') row.status='NO_LOCAL_SHEET';
      details.push(...rows);
      const sourceDigest=local?.evidence.sha256??(day?.supplied?nordic.inputSha256:
        sheet?sha(path):window?.sources.find(x=>x.session===date)?.sha256??null);
      let evidence=local?.evidence;
      if(day?.supplied){
        const product=mic+':day';
        const found=products().some(p=>p.mic===mic&&p.product===product);
        const rights=found?preflight(mic,product,date):null;
        evidence={status:found?'NORMALIZED_INPUT_ONLY':'NO_DAY_PRODUCT',
          product:found?product:null,missingArchive:rights?.missing.archive??null,
          archiveWrite:false,collectionAuthorized:false,modelInput:false,publicationApproved:false};
      }
      return {date,sourceDigest,...(evidence?{evidence,unbound:local?.unbound}:{}),
        counts:counts(rows),approvedReplay:counts(verified),archiveRightsConfirmed};
    });
    markets[mic]={inventory,unbound:nordic?.unbound??0,lines:nordic?.sessions[0].review.length??catalog.shares.length,calendar:plan.calendar,sessions};
  }
  if(pending.size) throw Error('UNUSED_REGIONAL_INPUT');
  if(Object.keys(markets).length!==Object.keys(audit.summary.markets).length) throw Error('MISSING_MARKET');
  return {details,summary:{scope:'OFFLINE_CATALOG_REPLAY',collectionAuthorized:false,
    publicationApproved:false,modelInput:false,newPairs:0,markets,counts:counts(details),
    detailsSha256:digest(details)}};
}
export function readWideInputs(args){
    const inputs={},regional={};
    let extension;
    for(const arg of args){
      if(arg==='--details') continue;
      if(arg.startsWith('--xpra-details=')){
        if(extension||!arg.slice(15)) throw Error('XPRA_DETAILS');
        extension=arg.slice(15);
        continue;
      }
      // The monthly file is shared. Each supplied day still needs its own evidence.
      const monthly=/^XSWX@(\d{4}-\d{2})=(.+)$/.exec(arg);
      if(monthly){
        const [,month,path]=monthly;
        const records=read(path+'.json');
        if(!Array.isArray(records)||!records.length||records.length>2)throw Error('MONTHLY_SCOPE');
        const bytes=readFileSync(path);
        for(const record of records){
          const day=record?.session;
          if(typeof day!=='string'||!validSessionDate(day)||day.slice(0,7)!==month||
             record.market!=='XSWX'||record.product!=='XSWX:day')throw Error('MONTHLY_SCOPE');
          const id='XSWX@'+day;
          if(regional[id])throw Error('DUPLICATE_INPUT');
          regional[id]={bytes,record};
        }
        continue;
      }
      const match=/^((?:BALT|XPRA|XATH|XMAL|XMAD|XBUL|XZAG|XLJU|XWAR|XSWX)@\d{4}-\d{2}-\d{2})=(.+)$/.exec(arg);
      if(match){
        const [,id,path]=match;
        if(regional[id]) throw Error('DUPLICATE_INPUT');
        regional[id]={bytes:readFileSync(path),record:read(path+'.json')};
        continue;
      }
      const mic=arg.slice(0,4);
      if(!Object.hasOwn(currencies,mic)||arg[4]!=='='||inputs[mic]) throw Error('INPUT_SCOPE');
      inputs[mic]=readFileSync(arg.slice(5));
    }
    if(extension){
      const keys=Object.keys(regional).filter(id=>id.startsWith('XPRA@'));
      if(!keys.length) throw Error('XPRA_UNUSED_DETAILS');
      for(const id of keys) regional[id].extension=extension;
    }
    return {inputs,regional};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const {inputs,regional}=readWideInputs(process.argv.slice(2));
    const result=await wide(new Date(),inputs,regional);
    console.log(JSON.stringify(process.argv.includes('--details')?result.details:result.summary,null,2));
  }catch{console.error('MARKET_SESSION_REPLAY_FAILED');process.exitCode=1;}
}
