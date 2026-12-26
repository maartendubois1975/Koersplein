import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {inspectInbox} from './private-session-inbox.mjs';
const now=new Date('2026-12-29T23:45Z');
mock.timers.enable({apis:['Date'],now:+now});
const dir=mkdtempSync('/tmp/six-month-');
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync('data/euronext-zurich.json');
const line=JSON.parse(raw).shares.find(s=>s.currency==='CHF');
const dates=['2026-12-21','2026-12-22','2026-12-23'];
const header='Trade Date;ISIN;Trading Currency Code;Six Product Segment Desc;Instrument Sub Type;Opening Price Chf;Daily High Price Chf;Daily Low Price Chf;Closing Price Chf;Daily Volume;Number Of Trades';
const bytes=Buffer.from([header,...dates.map(d=>[d,line.isin,'CHF','Blue Chip Shares','Registered Share',2,3,1,2,10,1].join(';'))].join('\n'));
const records=dates.map(session=>({session,market:'XSWX',product:'XSWX:day',inventory:hash(raw),sha256:hash(bytes),
  source:'https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-202612.csv'}));
const write=(key,proof)=>{
  const path=dir+'/XSWX@'+key+'.bin';
  writeFileSync(path,bytes,{mode:0o600});
  writeFileSync(path+'.json',JSON.stringify(proof),{mode:0o600});
};
const check=async proof=>{
  write('2026-12',proof);
  const report=await inspectInbox(dir,now);
  assert.equal(report.newPairs,0);
  return {rejected:report.rejected,days:dates.map(date=>report.markets.XSWX.sessions.find(s=>s.date===date))};
};
try{
  const good=await check(records);
  assert.deepEqual(good.rejected,[]);
  for(const day of good.days){
    assert.equal(day.counts.LINE_PROOF_REQUIRED,1);
    assert.equal(day.lineChecks.unknown,0);
    assert.equal(day.status,'UNARCHIVED');
  }
  const changed=await check(records.map((r,i)=>i===1?{...r,sha256:'0'.repeat(64)}:r));
  assert.equal(changed.days[1].code,'REGIONAL_EVIDENCE');
  assert.deepEqual(changed.days[2],good.days[2]);
  for(const invalid of [[records[0],records[0]],[{...records[0],session:'2026-12-25'}],[{...records[0],session:'2026-11-30'}]])
    assert.equal((await check(invalid)).rejected[0].code,'PRIVATE_MONTH_REJECTED');
  write(dates[0],records[0]);
  const collision=await check(records);
  assert.equal(collision.rejected[0].code,'DUPLICATE_SIX_SESSION');
  assert.equal(collision.days[0].status,'NO_VERIFIED_ARCHIVE');
  assert.deepEqual(collision.days[1],good.days[1]);
}finally{rmSync(dir,{recursive:true});mock.timers.reset();}
