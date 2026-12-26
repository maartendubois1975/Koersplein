import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compareClose} from './gcf-close.mjs';
import {currencies,orderBooks,inspectWide} from './nordic-wide.mjs';
import {fixture} from './fixture-baltic.mjs';
import {balticBatch} from './baltic-wide.mjs';

const now=new Date('2026-12-20T08:00Z');
const meta={feed:'GCF',type:'ORDER_BOOK_SUMMARY',transition:'POST_TRADE',field:'OFFICIAL_CLOSE'};
for(const date of ['2026-12-17','2026-12-18']){
  for(const [mic,currency] of Object.entries(currencies)){
    const rows=Array.from(orderBooks(mic).books.values(),x=>{
      const line={date,mic:x.market,book:x.book,segment:x.segment,isin:x.isin,symbol:x.symbol,currency};
      return {...line,kind:'OFFICIAL_DAY',open:'11.32',close:'12.38',volume:'100',
        gcf:{...line,...meta,value:'12.380'}};
    });
    const review=()=>inspectWide(mic,Buffer.from(JSON.stringify(rows)),now).sessions.find(s=>s.date===date).review;
    const initial=review();
    const index=initial.findIndex(x=>x.closeCheck==='CLOSE_MATCH_REQUIRES_PROOF');
    assert.ok(index>=0);
    assert.equal(initial[index].status,'PAIR_REQUIRES_PROOF');
    const row=rows[index];
    for(const [patch,status] of [[{transition:'CLOSED'},'CLOSE_BASIS_REVIEW'],[{field:'LAST_TRADE'},'CLOSE_BASIS_REVIEW'],
      [{book:'wrong'},'CLOSE_BOOK_UNBOUND'],[{date:'2026-12-16'},'CLOSE_IDENTITY_REVIEW'],
      [{currency:'USD'},'CLOSE_IDENTITY_REVIEW'],[{value:'12.3800000000000001'},'CLOSE_CONFLICT'],
      [{value:'1e2'},'CLOSE_FORMAT_REVIEW']]){
      assert.equal(compareClose({...row.gcf,...patch},row,row.close),status);
    }
    row.auction={...row.gcf,type:'OPENING_AUCTION',state:'EXECUTED',quantity:5,value:'11.320'};
    assert.equal(review()[index].openCheck,'OPEN_MATCH_REQUIRES_PROOF');
    row.auction.state='INDICATIVE';
    assert.equal(review()[index].status,'OPEN_BASIS_REVIEW');
    row.auction.state='EXECUTED';
    row.auction.value='11.3200000000000001';
    assert.equal(review()[index].status,'OPEN_CONFLICT');
    row.gcf.value='15.7';
    assert.equal(review()[index].status,'CLOSE_CONFLICT');
  }
  const {record,bytes}=fixture(date);
  const base=balticBatch(date,bytes,record,now);
  const packet=JSON.parse(bytes);
  packet.gcf=Object.values(base).map(({review})=>{
    const {mic,isin,symbol,segment}=review.find(r=>r.status==='OFFICIAL_CLOSE_UNPROVEN');
    return {...meta,mic,isin,symbol,segment,date,currency:'EUR',book:'unverified',value:'2'};
  });
  const run=()=>{
    const b=Buffer.from(JSON.stringify(packet));
    return balticBatch(date,b,{...record,sha256:createHash('sha256').update(b).digest('hex')},now);
  };
  assert.equal(packet.gcf.length,3);
  for(const {review} of Object.values(run())){
    assert.equal(review.find(r=>r.closeCheck==='CLOSE_BOOK_UNBOUND').status,'OFFICIAL_CLOSE_UNPROVEN');
  }
  packet.books=packet.gcf.map((msg,i)=>{
    const line={date,mic:msg.mic,segment:msg.segment,isin:msg.isin,symbol:msg.symbol,currency:'EUR',book:'TX'+(900+i)};
    msg.book=line.book;
    msg.auction={...line,type:'OPENING_AUCTION',state:'EXECUTED',quantity:10,value:'2'};
    return line;
  });
  const seal=()=>record.booksSha256=createHash('sha256').update(JSON.stringify(packet.books)).digest('hex');
  assert.throws(run,/BALTIC_BOOK_HASH/);
  seal();
  for(const {review} of Object.values(run())){
    const r=review.find(x=>x.book);
    assert.equal(r.openCheck,'OPEN_MATCH_REQUIRES_PROOF');
    assert.equal(r.closeCheck,'CLOSE_MATCH_REQUIRES_PROOF');
    assert.equal(r.status,'OFFICIAL_CLOSE_UNPROVEN');
  }
  const original=packet.books;
  for(const patch of [{date:'2026-12-16'},{book:original[1].book},{book:'invalid'}]){
    packet.books=[{...original[0],...patch},...original.slice(1)];
    seal();
    assert.throws(run,/BALTIC_BOOK_SCOPE/);
  }
  packet.books=original;
  seal();
  packet.gcf.push(packet.gcf[0]);
  assert.throws(run,/BALTIC_GCF/);
}
