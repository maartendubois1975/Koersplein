import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectCapture,lineStatus} from './adriatic-replay.mjs';
const date='2026-12-11',isin='HRBCINRA0003';
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
for(const [mic,segment,model,host] of [['XZAG','RO','CT','zse.hr'],['XZAP','SS','CTLL','zse.hr'],
  ['XLJU','A','CT','ljse.si'],['XLJM','N','AUCT','ljse.si']]){
  const row=[date,mic,segment,'TEST',isin,model,10,13,9,12,date,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR'];
  const url='https://rest.'+host+'/web/Bvt9fe2peQ7pwpyYqODM/price-list/'+mic+'/'+date+'/csv?language=EN';
  const read=(lines,patch={})=>{
    const bytes=Buffer.from([header,...lines.map(x=>x.join(','))].join('\n'));
    return inspectCapture(mic,date,{url,sha256:createHash('sha256').update(bytes).digest('hex'),...patch},bytes);
  };
  const entry=read([row]).get(isin);
  assert.equal(entry.status,'CHECKED');
  const status=r=>read([r]).get(isin).status;
  const zero=row.with(11,0).with(12,'0.00').with(13,'0.00');
  assert.equal(status(zero),'ZERO_REPORTED');
  assert.equal(status(zero.with(12,'0x0')),'VOLUME_UNVERIFIED');
  assert.equal(status(zero.with(13,'1e-999')),'TURNOVER_REVIEW');
  assert.equal(status(zero.with(17,'USD')),'TURNOVER_REVIEW');
  assert.equal(status(row.with(11,101)),'TRADE_UNVERIFIED');
  assert.equal(status(row.with(7,'1'+'0'.repeat(307)).with(13,'1'+'0'.repeat(310))),'TURNOVER_REVIEW');
  assert.equal(status(row.with(10,'2026-12-10')),'TRADE_UNVERIFIED');
  assert.equal(entry.segment,segment);
  assert.equal(lineStatus(new Map(),mic,isin,entry),'OUTSIDE_CATALOG');
  const item={mic,symbol:'TEST',currency:'EUR'};
  assert.equal(lineStatus(new Map([[isin,[item,item]]]),mic,isin,entry),'AMBIGUOUS');
  assert.equal(read([row.with(12,'')]).get(isin).status,'VOLUME_UNVERIFIED');
  assert.throws(()=>read([row],{url:url+'x'}),/EVIDENCE/);
  assert.throws(()=>read([row],{sha256:'0'.repeat(64)}),/EVIDENCE/);
  for(const bad of [[row,row],[row.with(0,'2026-12-10')],[row.with(1,'XAMS')]])
    assert.throws(()=>read(bad),/CAPTURE_SCHEMA/);
}
