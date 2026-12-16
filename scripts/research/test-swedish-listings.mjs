import assert from 'node:assert/strict';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {ngmIndex,issuerStatus,spotlight,datedFiles,additional} from './swedish-listings.mjs';

const now=new Date('2026-12-16T14:00Z');
for(const mic of ['XNGM','NSME']) {
  for(const date of ['2026-12-24','2026-06-19','2027-01-06','2027-12-31'])
    assert.equal(sessionCalendar(mic,date).open,false);
  for(const date of ['2026-10-30','2026-05-13','2027-03-25'])
    assert.equal(sessionCalendar(mic,date).halfDay,true);
  assert.equal(sessionCalendar(mic,'2026-04-01').halfDay,false);
  assert.equal(sessionCalendar(mic,'2026-05-15').open,true);
  assert.throws(()=>sessionCalendar(mic,'2028-01-03'),/YEAR_NOT_APPROVED/);
}
const dates=datedFiles(Buffer.from('["2026-12-16","2026-12-15"]'),now);
assert.deepEqual(dates.sessions,[{day:'2026-12-14',listed:false},{day:'2026-12-15',listed:true}]);
assert.throws(()=>datedFiles('["2026-12-15","2026-12-15"]',now),/DATE_INDEX/);
const isin='SE0006091476',lei='549300KPG3MTPY88U971';
const attrs={lei,entity:{category:'GENERAL',status:'ACTIVE'},registration:{status:'ISSUED'}};
const response={data:{id:lei,attributes:attrs},meta:{goldenCopy:{publishDate:'2026-12-16T00:00Z'}}};
assert.equal(issuerStatus(response,lei,now),'ACTIVE_GENERAL');
assert.throws(()=>issuerStatus(response,lei,new Date('2026-12-15')),/LEI_BINDING/);
assert.throws(()=>issuerStatus(response,'other',now),/LEI_BINDING/);
attrs.registration.status='LAPSED';
assert.equal(issuerStatus(response,lei,now),'ENTITY_REVIEW');
const id='XSAT0000302946';
const field=(label,value)=>'<span class="sl-ii__label">'+label+'</span><span class="sl-ii__value">'+value+'</span>';
const html='<title>AB Igrene (ABI) | Spotlight</title><a href="https://spotlightstockmarket.com/en/companies/irtrade?InstrumentId='+id+'" class="menu__link is--active">'+
  field('Instrument Type','Share')+field('CFI (ISO 10962)','ESVUFR')+field('Short Name','ABI')+
  field('ISIN-Code',isin)+field('Orderbook ID','302946')+
  field('First Traded','2014-08-22')+'<latest-trades orderbook="302946"></latest-trades>';
assert.throws(()=>spotlight(html.replace('orderbook="302946"','orderbook="123"'),id,isin),/BOOK/);
assert.equal(spotlight(html,id,isin).first,'2014-08-22');
assert.equal(spotlight(html,id,isin).symbol,'ABI');
assert.throws(()=>spotlight(html+field('Short Name','ABI'),id,isin),/DUPLICATE/);
assert.throws(()=>spotlight(html,id+'1',isin),/PAGE/);
assert.throws(()=>spotlight(html.replace('ESVUFR','RSSXXR'),id,isin),/IDENTITY/);
const share={insref:1,name:'Nowonomics',symbol:'NOWO',isin:'SE0015660840',type:'Shares',marketSegment:'NGM Growth Market'};
const input={url:'https://ngm-api-prod.vmate.se/instrument/list',total:2,pages:[{
  query:{page:0,size:30,market:'equities',instrumentType:'ALL'},observed:now.toISOString(),sha256:'a'.repeat(64),
  rows:[share,{insref:2,isin,type:'Rights'}]}]};
const index=ngmIndex(input);
assert.equal(index.size,1);
assert.equal(index.get(share.isin).mic,'NSME');
assert.equal(additional(index,[],[])[0].needsReview,true);
assert.equal(additional(index,[share],[]).length,0);
assert.throws(()=>ngmIndex({...input,total:3}),/PAGINATION/);
input.pages[0].rows[1]=share;
assert.throws(()=>ngmIndex(input),/DUPLICATE/);
for(const mic of ['XSAT','SPDK','SPNO']) {
  assert.equal(sessionCalendar(mic,'2026-04-01').halfDay,mic==='SPNO');
  assert.equal(sessionCalendar(mic,'2026-05-01').open,mic==='SPDK');
  assert.equal(sessionCalendar(mic,'2026-06-05').open,mic!=='SPDK');
  assert.equal(sessionCalendar(mic,'2027-03-25').halfDay,mic==='XSAT');
  assert.equal(sessionCalendar(mic,'2027-03-25').open,mic==='XSAT');
  assert.throws(()=>sessionCalendar(mic,'2028-01-03'),/YEAR_NOT_APPROVED/);
}
