import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {validLei} from '../history/issuer-identity.mjs';

const read=p=>JSON.parse(readFileSync(p));
const root='research/admission/2026-12-16/';
const hash=b=>createHash('sha256').update(b).digest('hex');

export function entity(record,lei){
  const {id,attributes:a}=record.data;
  if(!validLei(lei)||id!==lei||a.lei!==lei||a.entity.status!=='ACTIVE'||a.entity.category!=='GENERAL'||
    a.registration.status!=='ISSUED'||!a.entity.legalName.name.trim()||
    !(Date.parse(record.meta.goldenCopy.publishDate)<=Date.parse('2026-12-16T21:07Z'))) throw Error('ENTITY');
  return a.entity.legalName.name;
}

export function eventReview(rows,events,folder){
  return ['HRCRALRA0005','PLCPTRT00014','PLIZBLK00010','FI0009008098'].map(isin=>{
    const found=rows.filter(r=>r.isin===isin);
    if(found.length!==1||!['NO_MAPPING','CORROBORATED'].includes(found[0].status)) throw Error('IDENTITY');
    const {mic,referenceLei:lei,status}=found[0];
    const local=events.filter(e=>e.isin===isin&&e.mic===mic&&e.lei===lei&&e.requested==='true');
    if(!local.length||new Set(local.map(e=>e.end)).size!==1) throw Error('LOCAL_EVENT');
    const record=read(join(folder,lei));
    const result={isin,mic,lei,status,registry:entity(record,lei),recordHash:digest(record),
      firdsEnd:local[0].end||null,lastSessionConfirmed:false,admitted:false};
    if(isin==='PLIZBLK00010'){
      const file=join(folder,'izo.pdf');
      result.noticeHash=hash(readFileSync(file));
      if(result.noticeHash!=='e79db26c6f769a3ab8c7bd533543a702437a6c1500bbcd6c6068a4b572ac8b07')
        throw Error('NOTICE_CHANGED');
      const text=execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8'}).replace(/\s+/g,' ');
      if(!text.includes('IZOBLOK S.A.')||!text.includes('RB 27 2026')||
        !text.includes('terminu określonego na dzień 17 grudnia 2026 r.')) throw Error('NOTICE');
      result.withdrawalDeadline='2026-12-17';
    }
    if(isin==='PLCPTRT00014'){
      const page=readFileSync(join(folder,'captor'),'utf8');
      const text=page.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
      if(!text.includes('WSE Ticker CAPTORTX ISIN '+isin)) throw Error('ISSUER_PAGE');
      result.pageHash=hash(page);
      result.issuerTicker='CAPTORTX';
      result.directoryTicker=read('data/euronext-warsaw.json').shares.find(s=>s.isin===isin).symbol;
    }
    return result;
  });
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [archive,folder]=process.argv.slice(2);
  const map=read(join(archive,'Europe-map-20261216.json'));
  const changes=read(join(archive,'Issuer-changes-20261216.json'));
  if(digest(map)!==read(root+'europe-issuer-map.json').detailsSha256||
    digest(changes)!==read(root+'issuer-changes.json').detailsSha256) throw Error('INPUT_CHANGED');
  const details=eventReview(map,changes.events,folder);
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    checked:details.length,detailsSha256:digest(details),admitted:0,storedPairs:0
  },null,2));
}
