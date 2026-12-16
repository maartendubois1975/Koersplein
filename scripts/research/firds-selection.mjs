import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {follow,regional} from './europe-follow.mjs';
import {validIsin} from './nordic-main.mjs';
import {vehicle} from './central-screen.mjs';
import {readFileSync} from 'node:fs';

const directory='research/admission/2026-12-14/';
const venues=JSON.parse(readFileSync(directory+'regional-venues.json')).venues;
const parents=new Map(Object.entries(venues).flatMap(([mic,v])=>[mic,...v.segments].map(s=>[s,mic])));
const key=name=>name.normalize('NFKC').trim().toUpperCase().replace(/\s+/g,' ');
const distinct=a=>[...new Set(a)];
const temporary=/\b(BTA|BTU|INTERIM|SUBSCRIPTION RIGHTS?)\b/i;
function validLei(lei) {
  if(!/^[A-Z0-9]{18}\d{2}$/.test(lei)) return false;
  return BigInt(lei.replace(/[A-Z]/g,c=>parseInt(c,36)))%97n===1n;
}
export function select(records,base,extra) {
  const valid=records.filter(([mic,id,lei,name,ccy,start,requested])=>requested===true&&
    /^[A-Z0-9]{4}$/.test(mic)&&validIsin(id)&&validLei(lei)&&name&&
    /^[A-Z]{3}$/.test(ccy)&&start<='2026-12-12'&&!temporary.test(name));
  const byIsin=Object.groupBy(valid,r=>r[1]);
  const byName=Object.groupBy(valid,r=>(parents.get(r[0])||r[0])+'|'+key(r[3]));
  const byVenue=Object.groupBy(valid,r=>r[0]+'|'+r[1]);
  const names=Object.groupBy(extra.filter(r=>r.selection==='ISIN_REQUIRED'),r=>r.market+'|'+key(r.name));
  const result=[];
  for(const r of [...base,...extra]) {
    const named=r.selection==='ISIN_REQUIRED';
    const regionalRef=r.selection==='PRIMARY_REVIEW'||r.selection==='REFERENCE_ONLY';
    let matches;
    if(named) {
      const k=r.market+'|'+key(r.name);
      matches=names[k].length===1?byName[k]??[]:[];
    } else if(regionalRef) {
      matches=(byIsin[r.isin]??[]).filter(x=>parents.get(x[0])===r.market&&
        (r.mic===r.market||r.mic===x[0])&&(!r.lei||r.lei===x[2]));
    } else matches=byVenue[r.mic+'|'+r.isin]??[];
    const unique=matches.length===1?matches[0]:null;
    const sameIssuer=regionalRef&&matches.length>1&&distinct(matches.map(x=>x[0])).length===matches.length&&
      distinct(byIsin[r.isin].map(x=>x[2])).length===1;
    const state=sameIssuer?'SEGMENT_REVIEW':!matches.length?'UNMATCHED':!unique?'AMBIGUOUS':
      distinct(byIsin[unique[1]].map(x=>x[2])).length!==1?'ISSUER_CONFLICT':
      r.currency&&r.currency!==unique[4]?'CHECK_NOTIONAL_CURRENCY':
      vehicle(unique[3])?'VEHICLE_REVIEW':'REFERENCE_MATCH';
    result.push({market:r.market,source:r.source,name:r.name,selection:r.selection,state,
      originalIsin:r.isin,...(sameIssuer?{issuerLei:matches[0][2]}:{}),segments:distinct(matches.map(x=>x[0])).sort(),
      ...(state==='REFERENCE_MATCH'?{mic:unique[0],isin:unique[1],lei:unique[2],
        firstTradingDate:unique[5],notionalCurrency:unique[4],
        otherRequestedVenues:distinct(byIsin[unique[1]].map(x=>x[0])).filter(x=>x!==unique[0]).sort()}:{} )});
  }
  return result;
}
export function summarize(rows) {
  const totals={};
  for(const r of rows) {
    const group=totals[r.market]??={};
    group[r.state]=(group[r.state]??0)+1;
  }
  return {snapshot:'2026-12-12',totals,admitted:0,storedPairs:0,publicationApproved:false,
    modelInput:false,sha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const bytes=execFileSync('python3',[fileURLToPath(new URL('./firds-equities.py',import.meta.url)),process.argv[2]],
    {maxBuffer:80000000,encoding:'utf8'});
  const base=await follow(new Date('2026-12-16T10:00Z'));
  const rows=select(bytes.trim().split('\n').map(s=>JSON.parse(s)),base,regional(base));
  console.log(JSON.stringify(process.argv.includes('--details')?rows:summarize(rows),null,2));
}
