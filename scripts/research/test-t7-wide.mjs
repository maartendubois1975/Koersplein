import assert from 'node:assert/strict';
import {parseT7,summary,changes,checkPrints} from './t7-wide.mjs';
const date='2026-12-14',isin='DE0007164600';
const header='MIC Code;Instrument Type;Currency;Product Status;Instrument Status;DisableOnBookTrading;ISIN;Mnemonic;First Trading Date;Last Trading Date;Market Segment;Unit of Quotation;Instrument ID;Primary';
const row='XETR;CS;EUR;Active;Active;N;'+isin+';TEST;2020-01-01;;REG;Shares;1;XFRA';
function parse(rows,mic='XETR',schema=header){
  return parseT7(Buffer.from(['Market:;'+mic,'Date Last Update:;14.12.2026',schema,...rows].join('\n')),mic,date);
}
const a=parse([row]),b=parse([row.replace('XETR','XFRA')],'XFRA');
assert.equal(summary([a,b]).sharedIsins,1);
assert.equal(a.rows[0].state,'REFERENCE_ONLY');
assert.throws(()=>parse([row,row]),/LINE/);
assert.throws(()=>parse([row],'XETR',header+';ISIN'),/SCHEMA/);
assert.throws(()=>parseT7(Buffer.from(''), 'XETR',date),/DATE/);
const multi=parse([row,row.replace(';1;', ';2;')]);
assert.ok(multi.rows.every(r=>r.state==='MULTIPLE_LINES'));
assert.deepEqual(changes(a,{...multi,date:'2026-12-15'}),{added:1,changed:1,unchanged:0,absent:0});
assert.throws(()=>changes(a,b),/ORDER/);
assert.equal(parse([row.replace('Shares','Other')]).rows[0].state,'IDENTITY_REVIEW');
const trade={messageId:'XETA'+isin+'EUR1',rts:1,tradingDateAndTime:date+'T08:00:00.123456789Z',
  publicationDateAndTime:date+'T08:00:00.223456789Z',venueOfExecution:'XETA',venueOfPublication:'XCEF',
  transactionIdentificationCode:'001',instrumentIdentificationCode:isin,price:10,quantity:20,
  priceNotation:'MONE',priceCurrency:'EUR',tradingSystem:'CLOB'};
const run=(book,patch={})=>checkPrints(book,[JSON.stringify({...trade,...patch})],date,new Date('2026-12-15T01:00Z'));
const result=await run(a,{flags:'ALGO'});
assert.equal(result.counts.PRINT_PAIR,1);
assert.equal(result.storedPairs,0);
assert.equal((await run(a,{priceCurrency:'USD'})).counts.REVIEW,1);
await assert.rejects(run(b),/SCOPE/);
await assert.rejects(run(multi),/NO_MATCH/);
await assert.rejects(run(parse([row.replace('EUR','USD')])),/NO_MATCH/);
