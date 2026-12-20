import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {growthLines,compare,report} from './mediterranean-reference.mjs';

const now=new Date('2026-12-20T12:00Z');
const ids=JSON.parse(readFileSync('data/euronext-athens.json')).shares.slice(0,14).map(s=>s.isin);
const header='DATE ISIN SYMBOL(GR) SYMBOL(EN) PRICE VOLUME MAX MIN TRADE VALUE TRADES OPENING % CHANGE';
const widths=[8,15,12,12,12,16,12,12,20,8,12,10];
for(const date of ['2026-12-17','2026-12-18']){
  const day=date.replaceAll('-','');
  const rows=ids.map((isin,i)=>[day,isin,'TESTGR','TEST'+i,i===1?'16000':'13250',i?'20':'0',
    i?'14400':'0',i?'11500':'0','260000',i?'4':'0',i?'12400':'0','-200']
    .map((x,j)=>x.padEnd(widths[j])).join(' ')+' ');
  const bytes=Buffer.from([header,...rows].join('\r\n'));
  const proof={market:'ENAX',session:date,sha256:createHash('sha256').update(bytes).digest('hex'),
    source:'https://athens.euronext.com/en/market-data/statistics/eod-closing-prices/alternative/stocks/0/'+day+'/txt'};
  const lines=growthLines(date,bytes,proof,now);
  assert.equal(lines.length,14);
  assert.equal(lines[0].status,'ZERO_VOLUME_REVIEW');
  assert.equal(lines[1].status,'CLOSE_OUTSIDE_RANGE');
  assert.ok(lines.slice(2).every(r=>r.status==='LINE_PROOF_REQUIRED'&&r.unit===null&&!('open' in r)));
  for(const patch of [{source:proof.source.replace('alternative','regulated')},{session:'2026-12-16'},
    {market:'XATH'},{sha256:'bad'}]) assert.throws(()=>growthLines(date,bytes,{...proof,...patch},now),/EVIDENCE/);
  const ref={mic:'ENAX',isin:ids[0],state:'REFERENCE_MATCH',firstTradingDate:date};
  assert.equal(compare(lines,[ref],date)[0],'MIC_ISIN_ONLY');
  assert.equal(compare(lines,[ref,ref],date)[0],'AMBIGUOUS');
  assert.equal(compare(lines,[{...ref,mic:'XATH'}],date)[0],'OTHER_MIC_ONLY');
  assert.equal(compare(lines,[{...ref,firstTradingDate:'2026-12-21'}],date)[0],'DATE_OR_STATE_REVIEW');
  assert.throws(()=>report(bytes,{},now),/FIRDS_SNAPSHOT/);
}
