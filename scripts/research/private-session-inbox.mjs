import {inspectCapture} from './candidate-private-replay.mjs';
import {parentMarkets} from './adriatic-growth.mjs';
// Existing private captures only. No download, archive mutation or quote output.
import {constants,openSync,closeSync,fstatSync,readFileSync,realpathSync,lstatSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {forwardSessions,dueDates} from './forward-sessions.mjs';
import {europeWindow} from './europe-session-window.mjs';

export async function inspectInbox(dir,now=new Date()){
  const root=realpathSync(dir),stat=lstatSync(root);
  if(root!==resolve(dir)||!stat.isDirectory()||stat.uid!==process.getuid()||(stat.mode&0o077)||
    root.startsWith(realpathSync('.')+'/')||root===realpathSync('.'))throw Error('PRIVATE_DIRECTORY');
  const due=new Set();
  for(const window of await europeWindow(now)){
    for(const day of dueDates(window).dates)due.add(window.mic+'@'+day);
  }
  const names=new Set(readdirSync(root)),packets={},inputs={},rejected=[];
  let budget=256*1024*1024;
  function read(name,max=64000000){
    const fd=openSync(join(root,name),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    try{
      const s=fstatSync(fd);
      if(!s.isFile()||s.nlink!==1||s.uid!==process.getuid()||(s.mode&0o077)||!s.size||
        s.size>max||s.size>budget)throw Error('PRIVATE_FILE');
      budget-=s.size;
      const bytes=readFileSync(fd);
      if(bytes.length!==s.size)throw Error('FILE_CHANGED');
      return bytes;
    }finally{closeSync(fd);}
  }
  for(const name of [...names].sort()){
    const match=/^((BALT|XPRA|XATH|XMAL|XMAD|XBUL|XZAG|XLJU|XWAR|XSWX|ENAX|XZAP|XLJM)@(\d{4}-\d{2}-\d{2}))\.bin(?:\.json)?$/.exec(name);
    if(!match)continue;
    const [,id,mic,date]=match;
    if(name.endsWith('.json')&&names.has(id+'.bin'))continue;
    const venues=mic==='BALT'?['XTAL','XRIS','XLIT']:mic==='ENAX'?['XATH']:[parentMarkets[mic]??mic];
    if(!venues.some(m=>due.has(m+'@'+date)))continue;
    try{
      const record=JSON.parse(read(id+'.bin.json',1000000));
      const inventory=mic==='ENAX'||Object.hasOwn(parentMarkets,mic)?read(id+'.bin.lines.json'):undefined;
      packets[id]={record,inventory,bytes:read(id+'.bin')};
    }catch{rejected.push({id,code:'PRIVATE_PACKET_REJECTED'});}
  }
  // A single SIX month-to-date file, with a separate source record per session.
  for(const name of names){
    const match=/^(XSWX@(\d{4}-\d{2}))\.bin(?:\.json)?$/.exec(name);
    if(!match)continue;
    const [,key,month]=match;
    if(name.endsWith('.json')&&names.has(key+'.bin'))continue;
    if(![...due].some(id=>id.startsWith(key+'-')))continue;
    try{
      const records=JSON.parse(read(key+'.bin.json',1000000));
      if(!Array.isArray(records)||!records.length||records.length>31)throw Error('MONTH_SCOPE');
      const batch=new Map();
      for(const record of records){
        const date=record?.session;
        if(typeof date!=='string'||date.slice(0,7)!==month||!due.has('XSWX@'+date)||
          batch.has(date)||record.market!=='XSWX'||record.product!=='XSWX:day')throw Error('MONTH_SCOPE');
        batch.set(date,record);
      }
      const bytes=read(key+'.bin',8000000);
      for(const [date,record] of batch){
        const id='XSWX@'+date;
        if(names.has(id+'.bin')||names.has(id+'.bin.json')){
          delete packets[id];
          rejected.push({id,code:'DUPLICATE_SIX_SESSION'});
        }else packets[id]={bytes,record};
      }
    }catch{rejected.push({id:key,code:'PRIVATE_MONTH_REJECTED'});}
  }
  for(const mic of ['XSTO','XCSE','XHEL','XICE']){
    if(!names.has(mic+'.json')||![...due].some(id=>id.startsWith(mic+'@')))continue;
    try{
      const bytes=read(mic+'.json',32000000);
      const extra=mic+'.books.json';
      inputs[mic]=names.has(extra)?{bytes,reference:read(extra,16000000)}:bytes;
    }
    catch{rejected.push({id:mic,code:'PRIVATE_PACKET_REJECTED'});}
  }
  const report=await forwardSessions(now,packets,inputs);
  for(const mic of ['XMIL','XOSL']){
    for(const session of report.markets[mic].sessions){
      const id=mic+'@'+session.date,name=id+'-official.json.gz';
      if(!names.has(name))continue;
      try{
        session.diagnostics=await inspectCapture(mic,session.date,read(name),now);
        if(session.diagnostics.findings.length)rejected.push({id,code:'QUOTE_REVIEW_REQUIRED'});
      }catch{rejected.push({id,code:'CAPTURE_REJECTED'});}
    }
  }
  report.rejected.push(...rejected);
  return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const report=await inspectInbox(process.argv[2]);
    console.log(JSON.stringify(report));
    if(report.rejected.length||Object.values(report.markets).some(m=>[...m.sessions,...(m.growth??[])].some(s=>s.status==='REJECTED')))process.exitCode=1;
  }catch{console.error('PRIVATE_INBOX_FAILED');process.exitCode=1;}
}
