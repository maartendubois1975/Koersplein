import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {progress} from './frozen-progress.mjs';
const read=f=>JSON.parse(readFileSync(f));
const ledger=read('data/opportunity-ledger.json');
const p=ledger.find(x=>x.ticker==='BFIT'&&x.referenceDate==='2026-11-26');
const before=JSON.stringify(p);
const cutoff='2026-11-27';
function run(edit) {
  return progress(p,cutoff,day=>{
    assert.ok(day<=cutoff);
    const s=read('data/daily-sessions/XAMS/'+day+'.json');
    if(day===cutoff) edit(s,s.results.find(r=>r.isin===p.isin));
    return s;
  });
}
assert.equal(run(()=>{}).count,1);
assert.equal(run((s,r)=>r.bar.high=2*p.referenceClose).hit,null);
assert.equal(run((s,r)=>r.bar.close=2*p.referenceClose).hit,cutoff);
assert.equal(run((s,r)=>r.status='NO_TRADES').noTrades,1);
assert.equal(run((s,r)=>r.status='MISSING').missed,1);
assert.equal(run((s,r)=>s.results=[r]).latest.group,null);
assert.throws(()=>run((s,r)=>s.results.push(r)),/DUPLICATE/);
assert.throws(()=>run(s=>s.generatedAt='2026-12-01T10:00Z'),/SNAPSHOT/);
assert.throws(()=>progress({...p,referenceClose:1},cutoff),/CHANGED/);
assert.throws(()=>progress(p,p.endDate),/INTERIM/);
assert.equal(JSON.stringify(p),before);
