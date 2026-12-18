// Offline review only. Legal status and venue evidence are independent.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {follow,regional} from './europe-follow.mjs';
import {validLei} from '../history/issuer-identity.mjs';

const read=file=>JSON.parse(readFileSync(file));
const originalCutoff=Date.parse('2026-12-16T16:00:00Z');

export function registration(entity,lei,cutoff=originalCutoff){
  if(!entity) return 'NOT_FOUND';
  if(entity.lei!==lei||!validLei(lei)||!entity.name.trim()) throw Error('ENTITY_ID');
  if(entity.status!=='ACTIVE'||entity.expiration) return 'INACTIVE_OR_EXPIRING';
  if(entity.category!=='GENERAL') return 'CATEGORY_REVIEW';
  if(entity.registration!=='ISSUED'||!(Date.parse(entity.updated)<=cutoff)||
     !(Date.parse(entity.renewal)>cutoff)) return 'REGISTRATION_REVIEW';
  if(entity.validation!=='FULLY_CORROBORATED'||!/^RA\d{6}$/.test(entity.authority)||
    !entity.number.trim()||!entity.jurisdiction) return 'EVIDENCE_REVIEW';
  return 'REGISTRY_MATCH';
}

export function venue(mic,lei,records,events){
  const local=records.filter(r=>r[0]===mic);
  const updates=events.filter(e=>e.mic===mic);
  if(local.some(r=>r[2]!==lei)||updates.some(e=>e.lei!==lei)) return 'ISSUER_CONFLICT';
  if(updates.some(e=>e.kind==='TermntdRcrd'||e.end&&e.end<='2026-12-16')) return 'END_REVIEW';
  if(updates.length) return 'CHANGE_REVIEW';
  if(!local.length) return 'NO_LOCAL_REFERENCE';
  if(local.length!==1) return 'MULTIPLE_RECORDS';
  return local[0][6]===true?'ISSUER_REQUEST':'NO_ISSUER_REQUEST';
}

export function assess(map,inventory,entities,records,deltas){
  const byId=Object.groupBy(records,r=>r[1]);
  const updates=Object.groupBy(deltas,e=>e.isin);
  if(map.length!==inventory.length) throw Error('INVENTORY');
  const results=[];
  for(const [i,r] of map.entries()){
    if(r.status!=='NEW_LINK') continue;
    const listing=inventory[i],lei=r.after[0],isin=r.isin;
    if(r.market!==listing.market||listing.isin!==isin||listing.name!==r.name||
        !listing.mic||!validLei(lei)||r.after.length!==1||r.before[0]!==lei)
      throw Error('LISTING_SCOPE');
    const entity=entities[lei];
    const registry=registration(entity,lei);
    const evidence=venue(listing.mic,lei,byId[isin]??[],updates[isin]??[]);
    results.push({market:r.market,mic:listing.mic,isin,lei,symbol:listing.symbol,name:r.name,
      currency:listing.currency??null,source:listing.source,prior:r.priorState,selection:r.selection,
      legalName:entity?.name,jurisdiction:entity?.jurisdiction,registry,evidence,
      evidenceGrantsAdmission:false,newPairs:0});
  }
  return results;
}

export function summary(rows){
  const counts=values=>Object.fromEntries(Object.entries(Object.groupBy(values,x=>x)).map(([k,v])=>[k,v.length]));
  const issuers=Object.values(Object.groupBy(rows,r=>r.lei)).map(group=>group[0]);
  const markets={};
  for(const [market,items] of Object.entries(Object.groupBy(rows,r=>r.market))){
    markets[market]={rows:items.length,registry:counts(items.map(r=>r.registry)),
      venue:counts(items.map(r=>r.evidence)),both:items.filter(r=>r.registry==='REGISTRY_MATCH'&&r.evidence==='ISSUER_REQUEST').length};
  }
  return {uniqueInstruments:new Set(rows.map(r=>r.isin)).size,uniqueIssuers:issuers.length,
    issuerStatus:counts(issuers.map(r=>r.registry)),venueStatus:counts(rows.map(r=>r.evidence)),
    markets,detailsSha256:digest(rows),admitted:0,storedPairs:0};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [file,zip,full,delta]=process.argv.slice(2);
  const map=read(file);
  if(digest(map)!==read('research/admission/2026-12-16/europe-issuer-map.json').detailsSha256)
    throw Error('MAP_CHANGED');
  const keys=[...new Set(map.filter(r=>r.status==='NEW_LINK').map(r=>r.after[0]))];
  const run=(name,...args)=>execFileSync('python3',['scripts/research/'+name+'.py',...args],
    {input:JSON.stringify(keys),encoding:'utf8',maxBuffer:80000000});
  const entities=JSON.parse(run('gleif-entities',zip));
  const records=run('firds-equities',full).trim().split('\n').map(s=>JSON.parse(s));
  const deltas=JSON.parse(run('firds-deltas',delta,'--issuers'));
  const base=await follow(new Date('2026-12-16T10:00Z'));
  const rows=assess(map,[...base,...regional(base)],entities,records,deltas);
  console.log(JSON.stringify(process.argv.includes('--details')?rows:summary(rows),null,2));
}
