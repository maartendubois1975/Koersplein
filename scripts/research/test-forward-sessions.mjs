import {mock} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {forwardSessions} from './forward-sessions.mjs';
import {regionalSheet} from './regional-wide.mjs';
import {preflight} from './business-rights.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const now=new Date('2026-12-29T23:30Z');
mock.timers.enable({apis:['Date'],now:now.getTime()});
const early=new Date('2026-12-21T00:01Z');
const first=await forwardSessions(early);
assert.equal(Object.keys(first.markets).length,31);
assert.ok(Object.values(first.markets).every(m=>!m.sessions.length));
const packets={};
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
for(const [market,city,segment] of [['XZAG','zagreb','RP'],['XLJU','ljubljana','A']]){
  const raw=readFileSync('data/euronext-'+city+'.json');
  for(const session of ['2026-12-21','2026-12-22','2026-12-29']){
    const rows=JSON.parse(raw).shares.map(s=>[session,market,segment,s.symbol,s.isin,'CT',10,13,9,12,session,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR'].join(','));
    const bytes=Buffer.from([header,...rows].join('\n'));
    const product=market+':day',source=preflight(market,product,session).source.replace('{date}',session);
    packets[market+'@'+session]={bytes,record:{market,session,product,source,inventory:hash(raw),sha256:hash(bytes)}};
  }
}
const result=await forwardSessions(now,packets);
assert.equal(result.newPairs,0);
assert.equal(result.markets.XBSE.blocked,true);
assert.deepEqual(result.markets.XLON.sessions.map(s=>s.date),[29,24,23,22,21].map(d=>'2026-12-'+d));
for(const mic of ['XZAG','XLJU']){
  const rows=result.markets[mic].sessions;
  assert.equal(rows.filter(r=>r.status==='UNARCHIVED').length,3);
  assert.equal(rows.filter(r=>r.status==='NO_VERIFIED_ARCHIVE').length,2);
  assert.ok(rows.at(-1).counts.PAIR_REQUIRES_PROOF>0);
  for(const day of rows.filter(r=>r.status==="UNARCHIVED")){
    assert.ok(day.lineChecks.MATCH>0);
    assert.equal(Object.values(day.lineChecks).reduce((a,b)=>a+b,0),Object.values(day.counts).reduce((a,b)=>a+b,0));
  }
}
const p=packets['XZAG@2026-12-21'];
assert.throws(()=>regionalSheet('XZAG','2026-12-21',p.bytes,p.record,now),/REGIONAL_DATE/);
await assert.rejects(forwardSessions(early,packets),/UNUSED_FORWARD_INPUT/);
await assert.rejects(forwardSessions(now,{'XZAG@2026-12-25':p}),/UNUSED_FORWARD_INPUT/);
p.bytes.fill(0);
const rejected=await forwardSessions(now,packets);
assert.deepEqual(rejected.markets.XZAG.sessions.at(-1),{date:'2026-12-21',status:'REJECTED',code:'REGIONAL_EVIDENCE'});
assert.deepEqual(rejected.markets.XLJU,result.markets.XLJU);
assert.equal(rejected.markets.XZAG.sessions[0].status,'UNARCHIVED');
mock.timers.reset();
const refused=await forwardSessions(now,{'XPRA@2026-12-21':{bytes:Buffer.from('bad'),record:{source:'RE.zip'}}});
assert.equal(refused.markets.XPRA.sessions.find(s=>s.date==='2026-12-21').code,'XPRA_EVIDENCE');
assert.equal(refused.newPairs,0);
