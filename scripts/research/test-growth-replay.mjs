import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {growthReplay} from './athens-growth-replay.mjs';
import {candidateSession,candidateState,forwardSessions} from './forward-sessions.mjs';
const date='2026-12-21',now=new Date('2026-12-21T16:30Z');
const hash=b=>createHash('sha256').update(b).digest('hex');
const base='https://athens.euronext.com/en/';
const lines=JSON.parse(readFileSync('research/admission/athens/candidate-companies.json')).shares
  .filter(r=>r.primaryMic==='ENAX').map(({isin,symbol})=>({isin,symbol,mic:'ENAX',segment:'Growth',currency:'EUR',unit:'EUR'}));
const widths=[8,15,12,12,12,16,12,12,20,8,12,10];
const row=s=>['20261221',s.isin,'GREEK',s.symbol,'16500','6','17500','15500','99000','3','16000','0']
  .map((v,i)=>v.padEnd(widths[i])).join(' ')+' ';
const header='DATE ISIN SYMBOL(GR) SYMBOL(EN) PRICE VOLUME MAX MIN TRADE VALUE TRADES OPENING % CHANGE';
const bytes=Buffer.from([header,...lines.map(row),''].join('\r\n'));
function pack(items){
  const inventory=Buffer.from(JSON.stringify({date,source:base+'trade/trading-products/trading-issuers',lines:items}));
  return {bytes,inventory,record:{market:'ENAX',session:date,inventory:hash(inventory),sha256:hash(bytes),
    source:base+'market-data/statistics/eod-closing-prices/alternative/stocks/0/20261221/txt'}};
}
const packet=pack(lines);
const result=await forwardSessions(now,{['ENAX@'+date]:packet});
const {growth,sessions}=result.markets.XATH;
assert.equal(growth[0].counts.PAIR_REQUIRES_PROOF,7);
assert.equal(growth[0].archiveWrite,false);
assert.equal(sessions[0].status,'NO_VERIFIED_ARCHIVE');
assert.equal(await candidateState('XOSL',date,null),'NO_REVIEW');
assert.ok(!JSON.stringify(result).includes('16500'));
assert.throws(()=>growthReplay(date,packet,new Date('2026-12-21T15:59Z')),/GROWTH_DATE/);
assert.throws(()=>growthReplay(date,pack([...lines,lines[0]]),now),/GROWTH_LINE/);
assert.throws(()=>growthReplay(date,{...packet,bytes:Buffer.from('x')},now),/GROWTH_EVIDENCE/);
assert.equal(growthReplay(date,pack([{...lines[0],unit:'cents'}]),now).counts.UNIT_REVIEW,1);
for(const mic of ['XOSL','XMIL']){
  const file=JSON.parse(readFileSync('research/admission/daily/2026-12-18/'+mic+'.json'));
  assert.equal(await candidateState(mic,'2026-12-18',file),'BLOCKED');
  await assert.rejects(candidateState(mic,'2026-12-18',{...file,forwardArchive:{}}),/REVIEW_REQUIRED/);
}
for(const mic of ['XMIL','XOSL']){
  for(const read of [()=>({scope:'wrong'}),()=>{throw Error('private content');}]){
    assert.deepEqual(await candidateSession(mic,date,read),
      {date,status:'REJECTED',code:'CANDIDATE_REVIEW_REJECTED'});
  }
  assert.equal((await candidateSession(mic,date,()=>null)).candidate,'NO_REVIEW');
}
