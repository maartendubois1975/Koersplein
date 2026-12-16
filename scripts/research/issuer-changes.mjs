import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validLei} from '../history/issuer-identity.mjs';
import {validIsin} from './nordic-main.mjs';
import {digest} from './verify-session-history.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';

const read=file=>JSON.parse(readFileSync(file));
const root='research/admission/2026-12-16/';
const date='2026-12-16';

export function identifiers(response,lei) {
  const page=response.meta?.pagination;
  const url=new URL(response.links.first);
  if(!validLei(lei)||url.origin+url.pathname!=='https://api.gleif.org/api/v1/lei-records/'+lei+'/isins'||
    page?.currentPage!==1||page.lastPage!==1||page.total!==response.data.length||
    !(Date.parse(response.meta.goldenCopy.publishDate)<=Date.parse(date+'T19:13:00Z'))) throw Error('GLEIF_SCOPE');
  const ids=response.data.map(r=>{
    if(r.type!=='isins'||r.attributes.lei!==lei||!validIsin(r.attributes.isin)) throw Error('GLEIF_ID');
    return r.attributes.isin;
  });
  if(new Set(ids).size!==ids.length) throw Error('DUPLICATE_ISIN');
  return ids.sort();
}

export function classify(event,refs){
  if(!validLei(event.lei)||!validIsin(event.isin)||!validSessionDate(event.day)||event.day>date||
    !/^[A-Z0-9]{4}$/.test(event.mic)||event.requested!=='true') throw Error('EVENT_SCOPE');
  const same=refs.filter(r=>r.lei===event.lei&&r.isin===event.isin);
  const scope=same.some(r=>r.mic===event.mic)?'SAME_LISTING':same.length?'OTHER_VENUE':'OTHER_INSTRUMENT';
  const timing=validSessionDate(event.start)&&event.start>date?'FUTURE':
    validSessionDate(event.end)&&event.end<=date?'END_REVIEW':'REVIEW';
  return {...event,scope,timing};
}

export function verifyTransfer(change,metadata,share,ids){
  const [mic,isin]=change.listing.split(':');
  const next=change.events.filter(r=>r.mic===change.replacement&&r.kind==='NewRcrd'&&r.isin===isin);
  if(change.status!=='TRANSFER_REVIEW'||next.length!==1||next[0].requested!=='true'||
    !ids.includes(isin)||share.issuerId!=='LEI:'+next[0].lei||share.primaryMic!==mic||
    share.isin!==isin||share.symbol!==change.symbol||metadata.symbol!==share.symbol||
    metadata.isin!==isin||metadata.mic!==change.replacement||metadata.mic!=='MTAA'||
    metadata.segment!=='Euronext STAR Milan'||!/^[a-f0-9]{64}$/.test(metadata.sha256))
    throw Error('TRANSFER_MISMATCH');
  return {symbol:metadata.symbol,mic:metadata.mic,segment:metadata.segment,
    start:next[0].start,sourceHash:metadata.sha256,tradingCurrencyConfirmed:false,admitted:false};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [folder,archive,zips]=process.argv.slice(2);
  const refs=read(join(archive,'FIRDS-20261212.json'));
  const changes=read(join(archive,'Venue-changes-20261216.json'));
  if(digest(refs)!==read(root+'firds-selection.json').sha256||
    digest(changes)!==read(root+'venue-changes.json').detailsSha256) throw Error('INPUT_HASH');
  const checks=changes.map(change=>{
    const [mic,isin]=change.listing.split(':');
    const local=change.events.filter(r=>r.mic===mic&&r.isin===isin&&r.requested==='true');
    const lei=local[0]?.lei;
    if(!validLei(lei)||local.some(r=>r.lei!==lei)) throw Error('ISSUER');
    const response=read(join(folder,lei));
    const ids=identifiers(response,lei);
    if(!ids.includes(isin)) throw Error('MISSING_ISIN');
    refs.push({mic,isin,lei});
    const result={listing:change.listing,lei,ids,responseHash:digest(response)};
    if(change.status==='TRANSFER_REVIEW'){
      const share=read('research/milan/2026-11-26/approved-companies.json').shares.find(s=>s.isin===isin);
      result.transfer=verifyTransfer(change,read(join(folder,'metadata')),share,ids);
    }
    return result;
  });
  const leis=[...new Set(refs.map(r=>r.lei).filter(Boolean))];
  const events=JSON.parse(execFileSync('python3',['scripts/research/firds-deltas.py',zips,'--issuers'],
    {input:JSON.stringify(leis)})).filter(e=>e.requested==='true').map(e=>classify(e,refs));
  const counts={};
  for(const e of events){
    const group=counts[e.mic]??={};
    const key=e.scope+'_'+e.timing;
    group[key]=(group[key]??0)+1;
  }
  const details={checks,events};
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    issuers:leis.length,confirmedIdentifiers:checks.length,records:events.length,counts,
    transfer:checks.find(r=>r.transfer)?.transfer,detailsSha256:digest(details),storedPairs:0,admitted:0
  },null,2));
}
