import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectLjubljana} from './ljubljana-fixed.mjs';
const isin='DE0007164600',date='2026-12-23',day='23.12.2026';
function build(fields){
  const chars=Array(664).fill(' ');
  for(const [col,value] of Object.entries(fields))chars.splice(Number(col)-1,value.length,...value);
  return chars.join('');
}
function run(patch={},options={}){
  const header=build({2:'0002',7:day,41:options.mic??'XLJU'});
  const row=build({2:'0020',7:'15',12:'P',17:'TEST',26:isin,163:day,238:'10,0000',
    254:'11.0000',270:'2',573:'1',...patch});
  const bytes=Buffer.from([build({2:'0001',7:'110'}),header,row,...(options.dup?[row]:[])].join('\r\n'));
  return inspectLjubljana(options.date??date,{url:'https://www.ljse.si/datoteke/BTStecajEUR.txt',
    sha256:options.hash??createHash('sha256').update(bytes).digest('hex')},bytes,
    new Map([[isin,[{symbol:'TEST',mic:'XLJU',currency:'EUR'}]]])).get(isin);
}
const r=run();
assert.deepEqual([r.status,r.open,r.close,r.archiveEligible],['CANDIDATE',10,11,false]);
for(const [patch,status] of [[{270:''},'VOLUME_UNKNOWN'],[{270:'0'},'VOLUME_CONFLICT'],
  [{270:'0',573:'0'},'ZERO_REVIEW'],[{163:'22.12.2026'},'SESSION_UNVERIFIED'],
  [{238:''},'PRICE_MISSING'],[{17:'OTHER'},'LINE_REVIEW'],[{7:'99'},'TIER_REVIEW']]){
  const row=run(patch);
  assert.equal(row.status,status);
  assert(!('open' in row||'volume' in row||'close' in row));
}
for(const options of [{hash:'x'},{date:'2026-12-22'},{mic:'XLJM'},{dup:true}])
  assert.throws(()=>run({},options),/LJSE_/);
assert.throws(()=>run({238:'1e4'}),/LJSE_NUMBER/);
console.log('LJSE fixed format checks passed');
