import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {readFileSync} from 'node:fs';
import {preflight} from './business-rights.mjs';
import {inspectResponse,downloadDay,checkDownloads} from './closed-day-download.mjs';
const date='2026-12-21',now=new Date('2026-12-22T06:00Z');
mock.timers.enable({apis:['Date'],now:+now});
const original=globalThis.fetch;
let requests=0;
globalThis.fetch=async()=>{requests++;throw Error('UNEXPECTED_FETCH');};
try{
  const report=await checkDownloads();
  assert.deepEqual(report.days.map(r=>r.mic),['XWAR','XZAG','XLJU','XPRA']);
  assert.ok(report.days.every(r=>r.status==='RIGHTS_BLOCKED'));
  await assert.rejects(downloadDay('XWAR','2026-12-22'),/DAY_SCOPE/);
  await assert.rejects(downloadDay('XSWX',date),/DAY_SCOPE/);
  mock.timers.setTime(Date.parse('2026-12-21T18:14:59Z'));
  assert.equal((await downloadDay('XPRA',date)).status,'WAIT_FOR_FILE');
  mock.timers.tick(1000);
  assert.equal((await downloadDay('XPRA',date)).status,'WAIT_FOR_FINALIZATION');
  mock.timers.setTime(Date.parse('2026-12-21T22:00:00Z'));
  assert.equal((await downloadDay('XPRA',date)).status,'RIGHTS_BLOCKED');
  assert.equal(requests,0);
}finally{globalThis.fetch=original;mock.timers.reset();}
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
for(const [mic,city,segment] of [['XZAG','zagreb','RP'],['XLJU','ljubljana','A'],['XWAR','warsaw',null]]){
  const {shares}=JSON.parse(readFileSync('data/euronext-'+city+'.json'));
  const url=preflight(mic,mic+':day',date).source.replace('{date}',date).replace('{dd-mm-yyyy}','21-12-2026');
  const response=(data,patch={})=>Object.assign({url,status:200,redirected:false,headers:new Headers(),
    body:new Response(data).body},patch);
  const run=(data,patch)=>inspectResponse(mic,date,response(data,patch),now);
  await assert.rejects(run('bad',{redirected:true}),/DAY_RESPONSE/);
  await assert.rejects(run('bad',{url:url+'x'}),/DAY_RESPONSE/);
  await assert.rejects(run('bad',{status:206}),/DAY_RESPONSE/);
  await assert.rejects(run(Buffer.alloc(8000001)),/DAY_SIZE/);
  await assert.rejects(run('bad'),/CENTRAL_FILE|REGIONAL_INPUT/);
  if(!segment&&!process.env.GPW_TEST_DAY)continue;
  const data=segment?[header,...shares.map(s=>[date,mic,segment,s.symbol,s.isin,'CT',10,13,9,12,date,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR'].join(','))].join('\n'):readFileSync(process.env.GPW_TEST_DAY);
  const result=await run(data);
  assert.equal(result.status,'UNARCHIVED');
  assert.equal(result.archiveWrite,false);
  assert.ok(result.counts[segment?'PAIR_REQUIRES_PROOF':'LINE_PROOF_REQUIRED']>0);
  assert.ok(!JSON.stringify(result).includes('open_price'));
}
