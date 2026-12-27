// Research only. A replacement MIC is never an instruction to rewrite the register.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validLei} from '../history/issuer-identity.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';
import {digest} from './verify-session-history.mjs';
import {compare} from './seven-tapes.mjs';
import {readTapeZip} from '../audit/audit-euronext-trade-file.mjs';

const read=file=>JSON.parse(readFileSync(file));
const root='research/admission/2026-12-16/';
const session='2026-12-16';

export function changes(listings,events,asOf=session){
  if(!validSessionDate(asOf)) throw Error("SESSION_DATE");
  const grouped=Object.groupBy(events,e=>e.isin);
  const reviews=[];
  for(const row of listings){
    const [mic,isin]=row.listing.split(':');
    const records=(grouped[isin]??[]).filter(e=>validSessionDate(e.day)&&e.day<=asOf);
    const local=records.filter(e=>e.mic===mic);
    if(!local.length) continue;
    const ends=local.filter(e=>validSessionDate(e.end)&&e.end<=asOf);
    const stop=ends.find(e=>e.kind==='TermntdRcrd');
    const next=records.filter(e=>e.kind==='NewRcrd'&&e.requested==='true'&&
      e.mic!==mic&&/^[A-Z0-9]{4}$/.test(e.mic)&&validSessionDate(e.start)&&
      e.start<=asOf&&!e.end);
    const move=stop&&stop.requested==='true'&&validLei(stop.lei)&&
      (!row.lei||row.lei===stop.lei)&&local.every(e=>e.lei===stop.lei&&e.end===stop.end)&&
      next.length===1&&next[0].lei===stop.lei&&next[0].start>stop.end;
    reviews.push({market:row.market,listing:row.listing,symbol:row.symbol,
      status:move?'TRANSFER_REVIEW':ends.length?'END_REVIEW':'CHANGE_REVIEW',
      replacement:move?next[0].mic:null,events:records});
  }
  return reviews;
}

export function pairedCheck(lines,shares,change,asOf=session){
  const [mic,isin]=change.listing.split(':');
  const verified=Array.isArray(change.events)&&changes([change],change.events,asOf)[0];
  const milan=change.market==='XMIL'&&mic==='EXGM'&&change.replacement==='MTAA';
  const oslo=change.market==='XOSL'&&mic==='XOSL'&&change.replacement==='MERK';
  if(!(milan||oslo)||
    shares.filter(s=>s.isin===isin&&s.primaryMic===mic).length!==1||
    change.status!=='TRANSFER_REVIEW'||change.listing!==mic+':'+isin||
    shares.some(s=>s.isin===isin&&s.primaryMic===change.replacement)||
    verified?.replacement!==change.replacement||
    shares.filter(s=>s.isin===isin&&s.primaryMic===mic&&
      s.symbol===change.symbol&&s.currency===(oslo?'NOK':'EUR')&&
      verified.events.some(e=>e.requested==='true'&&!e.end&&e.kind==='NewRcrd'&&e.mic===change.replacement&&validLei(e.lei)&&s.issuerId==='LEI:'+e.lei)).length!==1) throw Error('TRANSFER_SCOPE');
  const projected=shares.map(s=>s.isin===isin&&s.primaryMic===mic?{...s,primaryMic:change.replacement}:s);
  const run=list=>compare(lines,change.market,asOf,list,[],true);
  const before=run(shares),after=run(projected);
  const target=change.replacement+':'+isin;
  const unaffected=r=>r.coverage.filter(c=>c.listing!==change.listing&&c.listing!==target);
  if(digest(unaffected(before))!==digest(unaffected(after))) throw Error('UNRELATED_CHANGE');
  const status=(r,key)=>r.coverage.find(c=>c.listing===key).status;
  return {listings:before.listings,unchanged:unaffected(before).length,
    original:status(before,change.listing),projected:status(after,target),beforePairs:before.pairs,afterPairs:after.pairs};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [folder,baseline]=process.argv.slice(2);
  const listings=read(baseline);
  if(digest(listings)!==read(root+'listing-reconciliation.json').rowsSha256) throw Error('BASELINE');
  const events=JSON.parse(execFileSync('python3',['scripts/research/firds-deltas.py',folder],
    {input:JSON.stringify(listings.map(r=>r.listing.split(':')[1])),maxBuffer:8000000}));
  const details=changes(listings,events);
  const transfers=details.filter(r=>r.market==='XMIL'&&r.status==='TRANSFER_REVIEW');
  if(transfers.length!==1) throw Error('TRANSFER_COUNT');
  const {lines,zipSha256,csvSha256}=await readTapeZip(join(folder,'MIL.zip'));
  const original=read(root+'six-current.json').markets.find(m=>m.market==='XMIL');
  if(csvSha256!==original.csvSha256) throw Error('TAPE_CHANGED');
  const catalog=read('research/milan/2026-11-26/approved-companies.json');
  const check=pairedCheck(lines,catalog.shares,transfers[0]);
  if(check.beforePairs!==original.pairs||check.listings!==original.listings) throw Error('CATALOG_CHANGED');
  const counts={};
  for(const r of details){
    const market=counts[r.market]??={};
    market[r.status]=(market[r.status]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    session,screened:listings.length,counts,detailsSha256:digest(details),
    milan:{zipSha256,csvSha256,...check},admitted:0,storedPairs:0,publicationApproved:false,modelInput:false
  },null,2));
}
