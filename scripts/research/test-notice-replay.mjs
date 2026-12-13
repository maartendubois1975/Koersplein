import assert from 'node:assert/strict';
import { mkdtemp, readFile, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { assess,build } from './notice-replay.mjs';
import { auditEuronextFile } from '../audit/audit-euronext-trade-file.mjs';

const share={symbol:'TEST',isin:'NO0000000000',primaryMic:'XOSL',currency:'NOK'};
const header='TradingDateTime,MifidInstrumentID,MifidPrice,MifidQuantity,MifidPriceNotation,MifidCurrency,Venue,MmtMarketMechanism,MmtNegotiationIndicator,MmtModificationIndicator,MmtBenchMarkIndicator,MmtContributionToPrice,MmtContingentTransactionIndicator,PublicationDateTime,TradeUniqueIdentifier';
const row=(day,id,qty)=>'2026-12-03T12:00:00Z,NO0000000000,2,'+qty+',MONE,NOK,XOSL,1,-,-,-,-,-,2026-12-'+day+'T12:00:00Z,'+id;
const replay=async (...extra)=>(await auditEuronextFile(['fixture',header,row('03','a',10),...extra],
  [share],'2026-12-03','XOSL',{listingDetails:true,quarantineConflicts:true})).listings[0];
const before=await replay();
const after=await replay(row('04','a',10),row('04','b',5));
assert.deepEqual(assess(before,after,2,15),{added:1,duplicates:1,matchedBefore:false,matchedAfter:true});
assert.equal(assess(before,after,2,20).matchedAfter,false);
const conflict=await replay(row('04','a',11));
assert.throws(()=>assess(before,conflict,1,10),/UNSAFE_COMPARISON/);
assert.throws(()=>assess(before,{...after,mic:'MERK'},2,15),/TARGET/);
assert.throws(()=>assess(after,before,1,10),/DELTA/);
const root=await mkdtemp(join(tmpdir(),'oslo-review-'));
try {
  const result=await build(root,root);
  assert.deepEqual(result,JSON.parse(await readFile('research/admission/2026-12-13/notice-replay.json')));
  assert.equal(result.pairs.flatMap(p=>p.missing).length,4);
  assert.equal(result.pairs.flatMap(p=>p.targets.flatMap(t=>t.tradeIds)).length,11);
} finally {await rmdir(root);}
console.log('Notice replay PASS');
