import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mock} from 'node:test';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {checkGrowth} from './adriatic-growth.mjs';
import {inspectInbox} from './private-session-inbox.mjs';
const now=new Date('2026-12-23T23:00Z'),date='2026-12-21';
mock.timers.enable({apis:['Date'],now:+now});
const dir=mkdtempSync('/tmp/growth-');
const hash=b=>createHash('sha256').update(b).digest('hex');
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
try{
  for(const [mic,segment,model,host] of [['XZAP','SS','CT','zse.hr'],['XLJM','N','AUCT','ljse.si']]){
    const line={mic,date,segment,model,symbol:'TEST',isin:'DE0007164600',currency:'EUR'};
    const inventory=Buffer.from(JSON.stringify([line]));
    const source='https://rest.'+host+'/web/Bvt9fe2peQ7pwpyYqODM/price-list/'+mic+'/'+date+'/csv?language=EN';
    const packet=(volume='100',symbol='TEST')=>{
      const bytes=Buffer.from(header+'\n'+[date,mic,segment,symbol,line.isin,model,10,13,9,12,date,2,volume,1100,'EQTY','ORD-SHARE','EUR','EUR'].join(','));
      return {bytes,inventory,record:{market:mic,source,session:date,sha256:hash(bytes),inventory:hash(inventory)}};
    };
    const run=p=>checkGrowth(mic,date,p,now);
    assert.equal(run(packet('')).counts.VOLUME_UNVERIFIED,1);
    assert.equal(run(packet('100','ALT')).counts.IDENTITY_REVIEW,1);
    const p=packet();
    assert.throws(()=>checkGrowth(mic,date,p,new Date(date+'T01:00Z')),/GROWTH_DATE/);
    assert.throws(()=>run({...p,record:{...p.record,source:source+'x'}}),/CAPTURE_EVIDENCE/);
    assert.throws(()=>run({...p,inventory:Buffer.from('[]')}),/GROWTH_EVIDENCE/);
    const file=dir+'/'+mic+'@'+date+'.bin';
    for(const [name,data] of [[file,p.bytes],[file+'.json',JSON.stringify(p.record)],[file+'.lines.json',inventory]])
      writeFileSync(name,data,{mode:0o600});
  }
  const result=await inspectInbox(dir,now);
  for(const parent of ['XZAG','XLJU']){
    const r=result.markets[parent].growth[0];
    assert.equal(r.counts.PAIR_REQUIRES_PROOF,1);
    assert.equal(r.archiveWrite,false);
  }
  writeFileSync(dir+'/XZAP@'+date+'.bin','corrupt');
  const bad=await inspectInbox(dir,now);
  assert.equal(bad.markets.XZAG.growth[0].status,'REJECTED');
  assert.deepEqual(bad.markets.XLJU,result.markets.XLJU);
  assert.equal(bad.newPairs,0);
}finally{rmSync(dir,{recursive:true});mock.timers.reset();}
