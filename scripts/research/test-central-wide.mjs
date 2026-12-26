import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {regionalSheet} from './regional-wide.mjs';
import {wide} from './market-wide-sessions.mjs';

const now=new Date('2026-12-20T08:00Z'), date='2026-12-18';
const hash=b=>createHash('sha256').update(b).digest('hex');
const file=readFileSync('data/euronext-zurich.json');
const {shares}=JSON.parse(file);
const header='Trade Date;ISIN;Trading Currency Code;Six Product Segment Desc;Instrument Sub Type;Opening Price Chf;Daily High Price Chf;Daily Low Price Chf;Closing Price Chf;Daily Volume;Number Of Trades';
const lines=shares.map(s=>[date,s.isin,s.currency,'Blue Chip Shares','Registered Share',2,3,1,2,10,1].join(';'));
function packet(rows){
  const bytes=Buffer.from([header,...rows].join('\n'));
  return {bytes,record:{market:'XSWX',product:'XSWX:day',session:date,inventory:hash(file),sha256:hash(bytes),
    source:'https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-202612.csv'}};
}
function run(rows){
  const {bytes,record}=packet(rows);
  return regionalSheet('XSWX',date,bytes,record,now);
}
assert.throws(()=>run([lines[0]+';extra']),/CENTRAL_FILE/);
assert.throws(()=>run([lines[0].replace(date,'2026-11-30')]),/CENTRAL_DATE/);
assert.throws(()=>run([lines[0].replace(date,'2026-12-17')]),/CENTRAL_ABSENT/);
const i=shares.findIndex(s=>s.currency==='CHF');
assert.equal(run([lines[i].replace(';10;1',';0;0')]).review[i].status,'ZERO_VOLUME_REVIEW');
const duplicate=run([...lines,lines[i]]);
assert.equal(duplicate.review[i].status,'AMBIGUOUS_LINE');
assert.equal(duplicate.unbound,2);
const packets={['XSWX@'+date]:packet(lines)};
if(process.env.SYNTHETIC_GPW){
  const bytes=readFileSync(process.env.SYNTHETIC_GPW);
  packets['XWAR@'+date]={bytes,record:{market:'XWAR',product:'XWAR:day',session:date,
    inventory:hash(readFileSync('data/euronext-warsaw.json')),sha256:hash(bytes),
    source:'https://www.gpw.pl/archiwum-notowan?fetch=1&type=10&instrument=&date=18-12-2026'}};
}
const {summary}=await wide(now,{},packets);
for(const key of Object.keys(packets)){
  const market=summary.markets[key.slice(0,4)];
  const session=market.sessions.find(s=>s.date===date);
  assert.equal(session.evidence.archiveWrite,false);
  assert.equal(session.unbound,0);
  assert.equal(session.counts.LINE_PROOF_REQUIRED,key.startsWith('XWAR')?394:shares.filter(s=>s.currency==='CHF').length);
  console.log(key,session.counts,session.evidence.missingArchive);
}

import {centralRows} from './central-wide.mjs';
assert.equal(duplicate.evidence.gaps.duplicateSource,2);
const other=shares.findIndex((s,j)=>j!==i&&s.currency==='CHF');
const sample=[shares[i],shares[other],shares[other]];
const batch={};
const earlier='2026-12-17';
const monthly=packet([lines[i],lines[other],lines[i].replace(date,earlier).replace(';10;1',';0;0'),
  lines[i].replace(shares[i].isin,'INVALID')]);
const decode=(day,bytes,items=sample)=>centralRows('XSWX',day,bytes,items,now,batch);
const check=decode(date,monthly.bytes);
assert.deepEqual(check.review.map(x=>x.status),['LINE_PROOF_REQUIRED','CATALOG_IDENTITY_REVIEW','CATALOG_IDENTITY_REVIEW']);
assert.deepEqual(check.gaps,{invalidIsin:1,unknown:0,duplicateSource:0,catalogReview:1});
assert.equal(decode(earlier,Buffer.from(monthly.bytes)).review[0].status,'ZERO_VOLUME_REVIEW');
assert.equal(decode(date,monthly.bytes,[{...shares[i],segment:'Different'}]).review[0].status,'SEGMENT_REVIEW');
assert.equal(decode(date,monthly.bytes,[shares[i]]).gaps.unknown,1);
monthly.bytes.fill(0);
assert.throws(()=>decode(date,monthly.bytes),/CENTRAL_FILE/);
if(process.env.SYNTHETIC_GPW){
  const {bytes}=packets['XWAR@'+date];
  const list=JSON.parse(readFileSync('data/euronext-warsaw.json')).shares;
  const gpw=centralRows('XWAR',date,bytes,[...list,list[0]],now,batch);
  assert.equal(gpw.gaps.catalogReview,1);
  assert.equal(gpw.review.filter(x=>x.status==='LINE_PROOF_REQUIRED').length,393);
}

import {readWideInputs} from './market-wide-sessions.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const temp=mkdtempSync(tmpdir()+'/six-session-');
try{
  const path=temp+'/month.csv',arg='XSWX@2026-12='+path;
  const combined=packet([...lines,...lines.map(l=>l.replace(date,earlier))]);
  writeFileSync(path,combined.bytes);
  const records=[{...combined.record,session:earlier},combined.record];
  const load=list=>{
    writeFileSync(path+'.json',JSON.stringify(list));
    return readWideInputs([arg]).regional;
  };
  const group=load(records);
  assert.equal(group['XSWX@'+earlier].bytes,group['XSWX@'+date].bytes);
  const sessionResults=(await wide(now,{},group)).summary.markets.XSWX.sessions;
  assert.deepEqual(sessionResults.map(s=>s.date),[earlier,date]);
  for(const s of sessionResults){
    assert.equal(s.sourceDigest,hash(combined.bytes));
    assert.equal(s.evidence.archiveWrite,false);
    assert.ok(s.counts.LINE_PROOF_REQUIRED>0);
  }
  assert.throws(()=>load([records[0],records[0]]),/DUPLICATE_INPUT/);
  assert.throws(()=>load([{...records[0],session:'2026-11-30'}]),/MONTHLY_SCOPE/);
  assert.throws(()=>load([]),/MONTHLY_SCOPE/);
  await assert.rejects(wide(now,{},load([records[0],{...records[1],sha256:'0'.repeat(64)}])),/REGIONAL_EVIDENCE/);
}finally{rmSync(temp,{recursive:true})}

const numeric=shares.findIndex(s=>s.currency==='CHF'&&/^\d+$/.test(s.symbol));
const otherCHF=shares.findIndex((s,j)=>s.currency==='CHF'&&j!==numeric);
const valor=shares[numeric].symbol;
const withValor=(v,extra=[])=>{
  const b=Buffer.from([header+';Valor Number',lines[numeric]+';'+v,...extra].join('\n'));
  return centralRows('XSWX',date,b,shares,now).review[numeric];
};
assert.equal(withValor(valor).valorCheck,'VALOR_MATCH');
assert.equal(withValor(valor).status,'LINE_PROOF_REQUIRED');
assert.equal(withValor(valor+'1').status,'VALOR_CONFLICT');
assert.equal(withValor('bad').status,'VALOR_INVALID');
assert.equal(withValor(valor,[lines[otherCHF]+';'+valor]).status,'VALOR_COLLISION');
