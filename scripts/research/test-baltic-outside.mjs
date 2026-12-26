import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {createHash} from 'node:crypto';
import {fixture} from './fixture-baltic.mjs';
import {forwardSessions} from './forward-sessions.mjs';
const now=new Date('2026-12-23T23:00Z'),date='2026-12-21';
mock.timers.enable({apis:['Date'],now:+now});
const hash=x=>createHash('sha256').update(x).digest('hex');
const {record,bytes}=fixture(date),packet=JSON.parse(bytes);
let list=Buffer.from(packet.list,'base64').toString();
packet.books=[];packet.gcf=[];
const isin='DE0007164600';
for(const [mic,code,city,book] of [['XTAL','TLN','Tallinn','TX1'],['XLIT','VLN','Vilnius','TX2'],['XRIS','RIG','Riga','TX3']]){
  const path='instrument/'+isin+'/trading?date='+date;
  const link='<a class="compname" href="/statistics/en/'+path+'">TEST</a>';
  list+='<tr>'+['',link,'2','','','','',3,1200,'','','','',code].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  const page='(21.12.2026) '+city+' market | First North shares TEST | ISIN '+isin+
    ' 2 EUR 0% High 3 Low 1 Open 2 Trades 3 Volume 1200 Turnover 2400';
  packet.pages.push(Buffer.from(page).toString('base64'));
  record.pages.push({mic,isin,url:'https://nasdaqbaltic.com/statistics/en/'+path,sha256:hash(page)});
  const line={date,mic,isin,symbol:'TEST',segment:'First North',book,currency:'EUR'};
  packet.books.push(line);
  packet.gcf.push({...line,feed:'GCF',type:'ORDER_BOOK_SUMMARY',transition:'POST_TRADE',field:'OFFICIAL_CLOSE',
    value:'2',auction:{...line,type:'OPENING_AUCTION',state:'EXECUTED',quantity:10,value:'2'}});
}
packet.list=Buffer.from(list).toString('base64');
record.list.sha256=hash(list);
async function check(){
  record.booksSha256=hash(JSON.stringify(packet.books));
  const bytes=Buffer.from(JSON.stringify(packet));
  record.sha256=hash(bytes);
  const report=await forwardSessions(now,{['BALT@'+date]:{bytes,record}});
  assert.equal(report.newPairs,0);
  assert.equal(report.archiveWrite,false);
  return mic=>report.markets[mic].sessions.at(-1).baltic;
}
const ok=await check();
for(const mic of ['XTAL','XLIT','XRIS']){
  assert.equal(ok(mic).bothPendingProof,1);
  assert.equal(ok(mic).outside.OFFICIAL_CLOSE_UNPROVEN,1);
}
packet.books[0].currency='USD';
packet.gcf[1].auction.book='TX3';
packet.gcf[2].value='3';
const bad=await check();
assert.equal(bad('XTAL').outside.BOOK_IDENTITY_REVIEW,1);
assert.equal(bad('XLIT').open.OPEN_IDENTITY_REVIEW,1);
assert.equal(bad('XRIS').close.CLOSE_CONFLICT,1);
for(const mic of ['XTAL','XLIT','XRIS'])assert.equal(bad(mic).bothPendingProof,0);
mock.timers.reset();
