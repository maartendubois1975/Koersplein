import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { reviewedOpeningReference, carriedDailyPrices, dailyRow } from '../../daily-session-view.mjs';
import { sessionCalendar } from './trading-calendar.mjs';
const read = file=>fs.readFile(file,'utf8').then(JSON.parse);
const file = 'data/approved-opening-reference-reviews.json';
const doc = await read(file);
const missing = {}, complete = {}, reviewed = {};
for (const market of ['XAMS','XBRU','XPAR','XDUB','XLIS']) {
  missing[market]=complete[market]=reviewed[market]=0;
  const dir='data/daily-sessions/'+market;
  for (const file of (await fs.readdir(dir)).filter(f=>/^2026-\d{2}-\d{2}\.json$/.test(f) && f>='2026-11-13.json' && f<='2026-12-02.json')) {
    const s=await read(dir+'/'+file);
    let gaps=0;
    const entries=doc.results?.[market]?.[s.session]??[];
    for (const entry of entries) {
      assert(sessionCalendar(market,entry.date).open);
      assert(sessionCalendar(market,entry.previousSession).open);
      for(let d=new Date(entry.previousSession+'T12:00:00Z'); ; ) {
        d.setUTCDate(d.getUTCDate()+1);const t=d.toISOString().slice(0,10);
        if(t===entry.date)break;
        assert(t<entry.date && !sessionCalendar(market,t).open);
      }
      const row=s.results.find(r=>r.isin===entry.isin && r.mic===entry.mic && r.symbol===entry.symbol);
      assert(row,'Every display review must refer to an archived row');
      const state={...row,date:s.session};
      const pair=reviewedOpeningReference(doc,state,market);
      assert(pair,'Every supplement must be accepted by the same browser validator');
      assert.equal(pair.open,row.sourceClose.close);
      if(entry.symbol==='MLGL') {
        assert.match(pair.label,/Vorige officiële slotreferentie/);
        assert.equal(entry.openingReference,4.5);
      }
      if(entry.symbol==='ALTOO') {
        assert.match(pair.label,/aandelensamenvoeging/);
        const changed=structuredClone(doc);
        changed.results[market][s.session].find(r=>r.isin===entry.isin).oldSharesPerNewShare=3335;
        assert.equal(reviewedOpeningReference(changed,state,market),null);
        assert.equal(entry.openingReference,0.6668);
      }
      assert.equal(row.status,'SESSION_UNVERIFIED');
      assert.equal(dailyRow(s,{isin:row.isin,primaryMic:row.mic,symbol:row.symbol},market),null);
      assert.equal(reviewedOpeningReference(doc,{...state,isin:'FR0000000000'},market),null);
      assert.equal(reviewedOpeningReference(doc,{...state,sourceClose:{...state.sourceClose,volume:3}},market),null);
      assert.equal(reviewedOpeningReference(doc,{...state,sourceClose:{...state.sourceClose,sourceSha256:'0'.repeat(64)}},market),null);
      reviewed[market]++;
    }
    for (const row of s.results) {
      if(['TRADED','NOT_LISTED','MARKET_CLOSED'].includes(row.status))continue;
      const state={...row,date:s.session};
      if(!carriedDailyPrices(state)&&!reviewedOpeningReference(doc,state,market))gaps++;
    }
    missing[market]+=gaps;
    if(!gaps)complete[market]++;
  }
}
assert.deepEqual(reviewed,{XAMS:3,XBRU:21,XPAR:90,XDUB:0,XLIS:4});
assert.deepEqual(missing,{XAMS:0,XBRU:0,XPAR:1,XDUB:1,XLIS:0});
assert.deepEqual(complete,{XAMS:14,XBRU:14,XPAR:13,XDUB:11,XLIS:12});

for(const [id,mic,isin,ticker] of [['amsterdam','XAMS','NL00150000S7','CABKA'],['brussel','XBRU','BE0003519270','COBH'],['paris','XPAR','ES0105910006','MLSJA']]){
 const market=(await read('data/markets.json')).venues.flatMap(v=>v.markets??[]).find(m=>m.mic===mic);
 const nodes=new Map();
 globalThis.document={querySelector(q){if(!nodes.has(q))nodes.set(q,{innerHTML:'',textContent:'',addEventListener(){}});return nodes.get(q);}};
 globalThis.location={search:'?market='+market.id+'&date=2026-11-13'};
 globalThis.fetch=async url=>({ok:true,json:async()=>read(url)});
 await import('../../generic-market.js?opening-reference='+id);
 for(let i=0;i<200&&!nodes.get('#market-meta')?.textContent.includes('bevestigde koersen');i++)await new Promise(r=>setTimeout(r,10));
 const html=nodes.get('#share-groups').innerHTML;
 const row=html.match(/<tr>[^]*?<\/tr>/g).find(x=>x.includes('isin='+isin)&&x.includes('symbol='+ticker));
 assert.match(row,/overgenomen openingsreferentie/);
 assert.doesNotMatch(row,/<td>—<\/td><td>€[^<]+<\/td><td>—<\/td><td>Koers niet bevestigd/);
}
console.log('118 dated display references in the original window across three markets; 2 unfilled openings; no traded candles or closing values replaced PASS');
