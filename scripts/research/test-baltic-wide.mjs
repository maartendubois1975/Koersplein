import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {markets} from '../history/providers/baltic-session.mjs';
import {balticBatch} from './baltic-wide.mjs';
import {wide} from './market-wide-sessions.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const encode=s=>Buffer.from(s).toString('base64');
const now=new Date('2026-12-20T08:00Z');
const base='https://nasdaqbaltic.com/statistics/en/';
function fixture(date){
  const record={session:date,inventories:{},pages:[]},packet={pages:[]};
  let list='';
  for(const [code,[mic,city]] of Object.entries(markets)){
    const raw=readFileSync('data/euronext-'+city.toLowerCase()+'.json');
    record.inventories[mic]=hash(raw);
    for(const [i,{isin,symbol}] of JSON.parse(raw).shares.entries()){
      const path='instrument/'+isin+'/trading?date='+date;
      const link='<a class="compname" href="/statistics/en/'+path+'">'+symbol+'</a>';
      const trades=i===0?0:3,volume=i===0?0:1200;
      list+='<tr>'+['',link,'2','','','','',trades,volume,'','','','',code].map(x=>'<td>'+x+'</td>').join('')+'</tr>';
      if(i===1) continue;
      const page='('+date.split('-').reverse().join('.')+') '+city+' market | First North shares '+
        (i===2?'MISMATCH':symbol)+' | ISIN '+isin+' 2 EUR 0% High 3 Low 1 Open 2 Trades '+trades+
        ' Volume '+(i===3?9:volume)+' Turnover 2400';
      packet.pages.push(encode(page));
      record.pages.push({mic,isin,url:base+path,sha256:hash(page)});
    }
  }
  packet.list=encode(list);
  record.list={url:base+'shares?date='+date,sha256:hash(list)};
  const bytes=Buffer.from(JSON.stringify(packet));
  record.sha256=hash(bytes);
  return {bytes,record};
}
const dates=['2026-12-17','2026-12-18'];
const inputs=Object.fromEntries(dates.map(date=>['BALT@'+date,fixture(date)]));
const {summary}=await wide(now,{},inputs);
for(const [mic] of Object.values(markets)){
  const {lines,sessions}=summary.markets[mic];
  for(const s of sessions){
    assert.deepEqual(s.counts,{ZERO_VOLUME_REVIEW:1,MISSING_TRADING_PAGE:1,IDENTITY_REVIEW:1,
      VOLUME_UNVERIFIED:1,OFFICIAL_CLOSE_UNPROVEN:lines-4});
    assert.equal(s.evidence.archiveWrite,false);
    assert.equal(s.evidence.suppliedPages,lines-1);
    assert.equal(s.unbound,0);
  }
}
const {bytes,record}=inputs['BALT@'+dates[0]];
for(const change of [r=>r.pages[0].url+='x',r=>r.pages[0].sha256='bad',r=>r.inventories.XLIT='bad',
  r=>r.pages.pop(),r=>r.session=dates[1],r=>r.list.sha256='bad']){
  const r=structuredClone(record);
  change(r);
  assert.throws(()=>balticBatch(dates[0],bytes,r,now),/BALTIC_/);
}
assert.throws(()=>balticBatch(dates[0],bytes,record,new Date('2026-12-17T06:00Z')),/BALTIC_SESSION/);
// Identical URLs across venues do not make the underlying pages interchangeable.
const swapped=structuredClone(record),data=JSON.parse(bytes);
const a=swapped.pages.findIndex(p=>swapped.pages.some(q=>p.isin===q.isin&&p.mic!==q.mic));
assert.ok(a>=0);
const b=swapped.pages.findIndex(p=>p.isin===swapped.pages[a].isin&&p.mic!==swapped.pages[a].mic);
data.pages[a]=data.pages[b];
swapped.pages[a].sha256=swapped.pages[b].sha256;
const altered=Buffer.from(JSON.stringify(data));
swapped.sha256=hash(altered);
const {mic,isin}=swapped.pages[a];
const review=balticBatch(dates[0],altered,swapped,now)[mic+'@'+dates[0]].review;
assert.equal(review.find(r=>r.isin===isin).status,'IDENTITY_REVIEW');
