import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectQuotes} from './candidate-private-replay.mjs';
import {parseEuronextQuoteHeader} from '../history/providers/euronext-live.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const date='2026-12-21',now=new Date('2026-12-22T00:00Z');
for(const [market,a,b,currency] of [['XMIL','MTAA','EXGM','EUR'],['XOSL','XOSL','MERK','NOK']]){
  const shares=[a,b].map(primaryMic=>({primaryMic,isin:'DE0007164600',currency,symbol:'TEST'}));
  const results=shares.map(s=>{
    const mic=s.primaryMic,raw='<p>private-input</p>',suffix=s.isin+'-'+mic;
    return {...s,mic,raw,rows:[],sourceSha256:hash(raw),
      sourceUrl:'https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+suffix,
      quote:{...parseEuronextQuoteHeader(raw,{...s,mic}),raw,sourceSha256:hash(raw),
        retrievedAt:now.toISOString(),sourceUrl:'https://live.euronext.com/en/ajax/getDetailedQuote/'+suffix}};
  }).reverse();
  delete results[1].quote;
  const run=()=>inspectQuotes({mic:market,shares},date,{market,session:date,observedAt:now.toISOString(),results},now);
  const r=run();
  assert.deepEqual(r.findings.map(x=>x.catalogIndex),[1,0]);
  assert.deepEqual(r.findings[0].failed,['IDENTITY','CURRENCY']);
  assert.deepEqual(r.findings[1].failed,['MISSING_QUOTE']);
  assert.ok(!JSON.stringify(r).includes('private-input'));
  results[0].quote.identityMatch=true;
  assert.throws(run,/QUOTE_PROJECTION/);
  results[0].quote.raw+='x';
  assert.throws(run,/QUOTE_BYTES/);
  results[0].raw+='x';
  assert.throws(run,/CAPTURE_BYTES/);
}
