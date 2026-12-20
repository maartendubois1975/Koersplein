import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {regionalSheet} from './regional-wide.mjs';
import {preflight} from './business-rights.mjs';
import {wide} from './market-wide-sessions.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const now=new Date('2026-12-20T08:00Z'),inputs={};
for(const date of ['2026-12-17','2026-12-18']){
  for(const city of ['athens','malta']){
    const raw=readFileSync('data/euronext-'+city+'.json');
    const {mic,shares}=JSON.parse(raw),product=mic+':day';
    const source=preflight(mic,product,date).source;
    const packet=bytes=>({bytes,record:{market:mic,product,session:date,source,
      inventory:hash(raw),sha256:hash(bytes)}});
    const run=bytes=>regionalSheet(mic,date,bytes,packet(bytes).record,now);
    if(city==='malta'){
      assert.throws(()=>run(Buffer.from('invalid')),/MALTA_WORKBOOK/);
      if(process.env.SYNTHETIC_MALTA)
        inputs[mic+'@'+date]=packet(readFileSync(process.env.SYNTHETIC_MALTA));
      continue;
    }
    const day=date.split('-').reverse().join('/');
    const lines=shares.map(({symbol,isin},i)=>[i===0?'INVALID':symbol,day,i===1?4:2,'B',
      i===2?0:10,i===2?0:3,i===2?0:1,20,i===2?0:1,i===2?0:2,isin].join(' '));
    const build=list=>Buffer.from(['SYMBOL DATE CLOSE B/S VOLUME HIGH LOW VALUE TRANS OPEN ISIN',...list].join('\n'));
    inputs[mic+'@'+date]=packet(build(lines));
    assert.throws(()=>run(build([...lines,lines[0]])),/ATHENS_FILE_IDENTITY/);
    assert.throws(()=>run(build([lines[0].replace(day,'16/12/2026')])),/ATHENS/);
    assert.equal(run(build(lines.slice(1))).review[0].status,'MISSING');
  }
}
const {summary}=await wide(now,{},inputs);
for(const s of summary.markets.XATH.sessions){
  assert.deepEqual(s.counts,{IDENTITY_REVIEW:1,CLOSE_OUTSIDE_RANGE:1,ZERO_VOLUME_REVIEW:1,PAIR_REQUIRES_PROOF:143});
  assert.equal(s.unbound,1);
  assert.equal(s.evidence.archiveWrite,false);
}
if(process.env.SYNTHETIC_MALTA) for(const s of summary.markets.XMAL.sessions){
  assert.deepEqual(s.counts,{PAIR_REQUIRES_IDENTITY:32,CURRENCY_REVIEW:1});
  assert.equal(s.evidence.archiveWrite,false);
}
