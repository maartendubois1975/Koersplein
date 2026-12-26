// Private index into approved archive bars. Never copy prices into the index.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,realpathSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {transaction} from './db.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {reconcile} from '../research/europe-pair-check.mjs';

const read=file=>JSON.parse(readFileSync(file));
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const valid=id=>/^[A-Z0-9]{4}:[A-Z0-9]{12}$/.test(id);

function fingerprint(listing,symbol,history,date){
  if(!valid(listing)||history.instrument.mic+':'+history.instrument.isin!==listing||
     history.instrument.symbol!==symbol)throw Error('IDENTITY');
  const bars=history.bars.filter(b=>b.date===date);
  if(bars.length!==1)throw Error('BAR_COUNT');
  const {open,close,volume}=bars[0],currency=history.instrument.currency;
  if(!/^[A-Z]{3}$/.test(currency)||![open,close].every(v=>Number.isFinite(v)&&v>0)||
     !Number.isSafeInteger(volume)||volume<=0)throw Error('BAR_INVALID');
  return digest([listing,symbol,date,currency,open,close,volume]);
}

export function lookup(db,listing,date){
  if(!valid(listing))throw Error('LISTING');
  const row=db.prepare('SELECT * FROM pairs WHERE listing=? AND session=?').get(listing,date);
  if(!row)return null;
  const history=read('data/history/'+listing+'.json');
  if(fingerprint(listing,row.symbol,history,date)!==row.proof)throw Error('ARCHIVE_CHANGED');
  const {open,close,volume}=history.bars.find(b=>b.date===date);
  return {listing,date,symbol:row.symbol,currency:history.instrument.currency,open,close,volume};
}

function connect(dir){
  const root=realpathSync(dir),repo=realpathSync('.');
  if(root!==resolve(dir)||root===repo||root.startsWith(repo+'/')||repo.startsWith(root+'/'))
    throw Error('PRIVATE_DIRECTORY');
  const file=join(root,'approved-pairs.sqlite');
  for(const path of [root,file,file+'-wal',file+'-shm',file+'-journal']){
    const s=lstatSync(path,{throwIfNoEntry:false});
    if(!s&&path!==root)continue;
    if(s.uid!==process.getuid()||(s.mode&0o077)||
       (path===root?!s.isDirectory():!s.isFile()||s.nlink!==1))throw Error('PRIVATE_ACCESS');
  }
  const mask=process.umask(0o077);
  try{return new DatabaseSync(file);}finally{process.umask(mask);}
}

export async function sync(dir,now=new Date()){
  const db=connect(dir);
  try{
    db.exec('PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS pairs(listing TEXT,session TEXT,market TEXT NOT NULL,symbol TEXT NOT NULL,proof TEXT NOT NULL,PRIMARY KEY(listing,session)) WITHOUT ROWID');
    if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('INDEX_CORRUPT');
    const insert=db.prepare('INSERT INTO pairs VALUES(?,?,?,?,?)');
    const find=db.prepare('SELECT * FROM pairs WHERE listing=? AND session=?');
    const result={};
    for(const catalog of await approvedCompanyUniverse()){
      const market=catalog.mic,last=latestClosedSession(market,now);
      const stats=result[market]={indexed:0,existing:0,missing:[],repairs:0,blocked:[]};
      const cache=new Map();
      function history(id){
        if(!valid(id))throw Error('LISTING');
        const path='data/history/'+id+'.json';
        if(!cache.has(id))cache.set(id,existsSync(path)?read(path):null);
        return cache.get(id);
      }
      for(let t=Date.parse('2026-12-21');t<=Date.parse(last);t+=86400000){
        const date=new Date(t).toISOString().slice(0,10);
        if(!sessionCalendar(market,date).open)continue;
        const path='data/daily-sessions/'+market+'/'+date+'.json';
        if(!existsSync(path)){stats.missing.push(date);continue;}
        try{
          const {details}=reconcile(catalog,date,read(path),history);
          const counts=transaction(db,()=>{
            let indexed=0,existing=0,repairs=0;
            for(const {listing,symbol,status} of details){
              const old=find.get(listing,date);
              if(status!=='VERIFIED'){
                if(old)throw Error('STATUS_CHANGED');
                if(!['NO_TRADES','NOT_LISTED'].includes(status))repairs++;
                continue;
              }
              const proof=fingerprint(listing,symbol,history(listing),date);
              if(old){
                if(old.market!==market||old.symbol!==symbol||old.proof!==proof)throw Error('CONFLICT');
                existing++;
              }else{
                insert.run(listing,date,market,symbol,proof);
                indexed++;
              }
            }
            if(db.prepare('SELECT count(*) n FROM pairs WHERE market=? AND session=?').get(market,date).n!==indexed+existing)
              throw Error('CATALOG_CHANGED');
            return {indexed,existing,repairs};
          });
          for(const k of Object.keys(counts))stats[k]+=counts[k];
        }catch(e){
          stats.blocked.push([date,['IDENTITY','STATUS_CHANGED','CONFLICT','CATALOG_CHANGED'].includes(e.message)?e.message:'CHECK_FAILED']);
        }
      }
    }
    return result;
  }finally{db.close();}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=await sync(process.argv[2]);
  console.log(JSON.stringify(result));
  if(Object.values(result).some(s=>s.blocked.length||s.missing.length))process.exitCode=1;
}
