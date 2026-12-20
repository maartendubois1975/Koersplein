import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {regionalSheet} from './regional-wide.mjs';
import {wide} from './market-wide-sessions.mjs';
import {orderBooks,currencies} from './nordic-wide.mjs';
import {preflight} from './business-rights.mjs';

const now=new Date('2026-12-20T08:00Z'),date='2026-12-18';
const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
const hash=b=>createHash('sha256').update(b).digest('hex');
const packets={},inputs={};
for(const [mic,city,segment] of [['XZAG','zagreb','RP'],['XLJU','ljubljana','A']]){
  const file=readFileSync('data/euronext-'+city+'.json');
  const {shares}=JSON.parse(file);
  const lines=shares.map(s=>[date,mic,segment,s.symbol,s.isin,'CT',10,13,9,12,date,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR']);
  const product=mic+':day',source=preflight(mic,product,date).source.replace('{date}',date);
  const pack=rows=>{
    const bytes=Buffer.from([header,...rows.map(r=>r.join(','))].join('\n'));
    return {bytes,record:{market:mic,session:date,product,source,inventory:hash(file),sha256:hash(bytes)}};
  };
  const packet=pack(lines);
  packets[mic+'@'+date]=packet;
  const run=({bytes,record})=>regionalSheet(mic,date,bytes,record,now);
  const result=run(packet);
  assert.equal(result.review.length,shares.length);
  assert.ok(result.review.every(r=>r.status==='PAIR_REQUIRES_PROOF'&&r.segment===segment));
  assert.equal(result.evidence.archiveWrite,false);
  for(const change of [{market:'XAMS'},{session:'2026-12-17'},{source:source+'x'},{product:'NASDAQ_POST_EQUITY'},
    {inventory:'0'.repeat(64)},{sha256:'a'.repeat(64)}])
    assert.throws(()=>run({...packet,record:{...packet.record,...change}}),/REGIONAL_/);
  assert.throws(()=>run({...packet,bytes:Buffer.concat([packet.bytes,Buffer.from(' ')])}),/EVIDENCE/);
  const first=lines[0];
  for(const row of [first.with(0,'2026-12-17'),first.with(1,'XBUL'),first.with(3,'"bad'),first.with(2,'INVALID')])
    assert.throws(()=>run(pack([row])),/REGIONAL_INPUT/);
  assert.throws(()=>run(pack([first,first])),/REGIONAL_INPUT/);
  for(const [index,value,status] of [[12,'','VOLUME_UNVERIFIED'],[3,'BAD','SYMBOL_REVIEW'],
    [16,'USD','CURRENCY_REVIEW'],[6,14,'PRICE_UNVERIFIED'],[13,2000,'TURNOVER_REVIEW']])
    assert.equal(run(pack([first.with(index,value)])).review[0].status,status);
  const zero=run(pack([first.with(11,0).with(12,0).with(13,0)]));
  assert.equal(zero.review[0].status,'ZERO_VOLUME_REVIEW');
  assert.equal(zero.review[1].status,'MISSING');
}
for(const [mic,currency] of Object.entries(currencies)){
  const {books}=orderBooks(mic);
  inputs[mic]=Buffer.from(JSON.stringify(Array.from(books.values(),x=>({
    mic:x.market,date,segment:x.segment,symbol:x.symbol,book:x.book,isin:x.isin,currency,
    kind:'OFFICIAL_DAY',open:'11.32',close:'12.38',volume:'100'
  }))));
}
const replay=await wide(now,inputs,packets);
assert.equal(replay.summary.newPairs,0);
assert.equal(replay.summary.counts.PAIR_REQUIRES_PROOF,1203);
for(const mic of ['XZAG','XLJU',...Object.keys(inputs)]){
  const [previous,current]=replay.summary.markets[mic].sessions;
  assert.equal(previous.sourceDigest,null);
  assert.ok(previous.counts.NO_LOCAL_SHEET>0);
  assert.equal(current.evidence.archiveWrite,false);
  assert.ok(current.sourceDigest);
}
assert.ok(!JSON.stringify(replay).includes('"11.32"'));
