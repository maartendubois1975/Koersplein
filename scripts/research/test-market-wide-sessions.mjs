import assert from 'node:assert/strict';
import {currencies,orderBooks,inspectWide} from './nordic-wide.mjs';
import {reconcileSheet,pragueStatuses} from './market-wide-sessions.mjs';
const date='2026-12-18',now=new Date('2026-12-20T05:30Z');
let total=0;
for(const mic of Object.keys(currencies)){
  const {books}=orderBooks(mic);
  total+=books.size;
  const run=rows=>inspectWide(mic,Buffer.from(JSON.stringify(rows)),now);
  for(const listing of [Array.from(books.values()).find(x=>x.status==='COMPANY_REVIEW'),
    Array.from(books.values()).find(x=>x.segment==='FIRST_NORTH')]){
    const {book,isin,symbol,segment}=listing;
    const row={mic:listing.market,date,book,isin,symbol,segment,currency:currencies[mic],
      kind:'OFFICIAL_DAY',open:'11.32',close:'12.38',volume:'100'};
    const state=rows=>run(rows).sessions.at(-1).review.find(x=>x.book===book);
    assert.equal(state([row]).status,'PAIR_REQUIRES_PROOF');
    assert.equal(state([row]).mic,listing.market);
    assert.equal(state([row]).reviewStatus,listing.status);
    assert.equal(state([row,row]).status,'DUPLICATE');
    assert.equal(state([]).status,'MISSING');
    for(const [change,status] of [[{isin:'bad'},'IDENTITY_CONFLICT'],[{currency:'BAD'},'IDENTITY_CONFLICT'],
      [{segment:'bad'},'SEGMENT_CONFLICT'],[{kind:'LAST'},'UNVERIFIED_BASIS'],
      [{volume:'0'},'ZERO_REVIEW'],[{open:null},'INCOMPLETE_PAIR']])
      assert.equal(state([{...row,...change}]).status,status);
    assert.throws(()=>run([{...row,date:'2026-12-19'}]),/SESSION_SCOPE/);
    const output=run([row]);
    assert.equal(output.storedPairs,0);
    assert.ok(!JSON.stringify(output).includes('11.32'));
  }
}
assert.equal(total,1114);
const mic='XAMS',isin='NL0000852564',symbol='AALB';
const share={isin,symbol,mic,currency:'EUR'};
const bar={date,open:11,close:12,volume:9};
const row={isin,symbol,mic,bar,status:'TRADED'};
const audit={market:mic,date,listing:mic+':'+isin,symbol,status:'VERIFIED'};
const history=()=>({instrument:share,bars:[bar]});
const status=(results,change={},proof=[audit])=>reconcileSheet({mic,shares:[{...share,...change}]},date,
  {market:mic,session:date,results},proof,history)[0].status;
assert.equal(status([row]),'VERIFIED');
assert.equal(status([row,row]),'AMBIGUOUS');
assert.equal(status([row],{currency:'USD'}),'UNIT_OR_IDENTITY_REVIEW');
assert.equal(status([row],{},[]),'OUTSIDE_ARCHIVE_CHECK');
assert.equal(status([{...row,bar:{...bar,open:10}}]),'PAIR_REVIEW');
assert.equal(status([{...row,symbol:'OTHER'}]),'SYMBOL_REVIEW');
assert.equal(status([{...row,mic:'XBRU'}]),'NO_SHEET_ROW');
const catalog={mic:'XPRA',shares:[{...share,mic:'XPRA',currency:'CZK',segment:'Prime Market'}]};
const win={mic:'XPRA',inventorySha256:'test',storedPairs:0,modelInput:false,publicationApproved:false,
  sources:[{session:date,sha256:'a'.repeat(64),source:'https://ftp.pse.cz/results.ak/pl261218.zip'}],
  listings:[{isin,segment:'Prime Market',sessions:['ZERO_VOLUME_REVIEW']}]};
assert.equal(pragueStatuses(catalog,win,date,'test')[0].status,'ZERO_VOLUME_REVIEW');
assert.equal(pragueStatuses(catalog,win,'2026-12-21','test'),null);
assert.throws(()=>pragueStatuses(catalog,win,date,'other'),/PSE_CONTEXT/);
win.listings[0].sessions[0]='VERIFIED';
assert.throws(()=>pragueStatuses(catalog,win,date,'test'),/PSE_STATUS/);
