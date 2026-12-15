import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compare} from './growth-archive.mjs';

const read=async f=>JSON.parse(await readFile(f));
const day='2026-12-14';
const snapshot=await read('data/daily-sessions/XBRU/'+day+'.json');
const row=snapshot.results.find(r=>r.isin==='BE0003519270');
const history=await read('data/history/ALXB:BE0003519270.json');
const check=(r,h=history)=>compare(day,'XBRU',row,{...snapshot,results:[r]},h);
assert.equal(check(row),'MATCH');
assert.equal(check(row,null),'MISSING_HISTORY');
assert.equal(check({...row,symbol:'?'}),'IDENTITY_REVIEW');
assert.equal(check({...row,bar:{...row.bar,volume:null}}),'VOLUME_UNCONFIRMED');
assert.equal(check({...row,bar:{...row.bar,volume:row.bar.volume+1}}),'CONFLICT');
assert.equal(check({...row,status:'NO_TRADES',bar:null}),'CONFLICT');
assert.equal(check({...row,sourceUrl:''}),'SOURCE_REVIEW');
assert.throws(()=>compare('2026-12-13','XBRU',row,snapshot,history),/CALENDAR/);
const zero=snapshot.results.find(r=>r.mic==='MLXB'&&r.status==='NO_TRADES');
const proof=e=>compare(day,'XBRU',zero,{...snapshot,results:[{...zero,evidence:e}]},null);
assert.equal(proof(zero.evidence),'NO_TRADES');
assert.equal(proof({...zero.evidence,isin:row.isin}),'PROOF_REVIEW');
assert.equal(proof({...zero.evidence,volume:null}),'VOLUME_UNCONFIRMED');
const root='research/admission/2026-12-15/';
const {markets}=await read(root+'growth-archive.json');
assert.equal(Object.keys(markets).length,8);
for(const m of Object.values(markets)){
  const pairs=new Set();
  function add(isin,date){
    assert(m.sessions.includes(date));
    const key=isin+'|'+date;
    assert(!pairs.has(key));
    pairs.add(key);
  }
  for(const s of m.series) for(const d of [...s.matched,...s.noTrade]) add(s.isin,d);
  for(const [id,d] of m.repairs) add(id,d);
  assert.equal(pairs.size,m.sessions.length*m.series.length);
  assert.equal(pairs.size,Object.values(m.counts).reduce((a,b)=>a+b,0));
}
const proofList=await read(root+'venue-crosscheck.json');
assert.equal(proofList.admitted+proofList.archived,0);
assert.equal(proofList.publication,false);
const leis=new Set();
for(const m of proofList.worklist){
  const rows=[...m.review,...m.repairs];
  assert.equal(rows.length,m.listed);
  assert.equal(rows.filter(r=>r.lei).length,m.matched);
  assert(m.repairs.every(r=>r.flags.length));
  for(const r of m.review){
    assert(r.primary==='XFRA'&&r.lei&&!r.approvedMic&&!r.flags.length);
    assert(!leis.has(r.lei));
    leis.add(r.lei);
  }
}
assert.equal(leis.size,55);
