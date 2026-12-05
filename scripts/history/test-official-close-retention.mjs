import assert from 'node:assert/strict';
import { euronextSessionClose } from './official-daily-status.mjs';
import { collectApprovedSession } from '../cloudflare/approved-daily-session.mjs';
import { reviewedSessionClose } from '../../daily-session-view.mjs';
const date='2026-12-04',share={isin:'FR001400QW73',symbol:'MLIME',name:'IMEON ENERGY',primaryMic:'XMLI'},identity={...share,mic:'XMLI'};
const snapshot={sourceUrl:'https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+share.isin+'-XMLI',sourceSha256:'a'.repeat(64),retrievedAt:'2026-12-05T06:00:00Z',rows:[{date,open:null,high:null,low:null,close:5.45,volume:0}]};
const reference=euronextSessionClose(snapshot,identity,date);
assert.equal(reference.kind,'OFFICIAL_REFERENCE');
for(const altered of [{...snapshot,sourceSha256:null},{...snapshot,sourceUrl:snapshot.sourceUrl+'-wrong'},{...snapshot,rows:[...snapshot.rows,...snapshot.rows]},{...snapshot,rows:[{...snapshot.rows[0],volume:null}]}])assert.equal(euronextSessionClose(altered,identity,date),null);
assert.equal(euronextSessionClose(snapshot,identity,'2026-12-03'),null);
const positive=euronextSessionClose({...snapshot,rows:[{...snapshot.rows[0],volume:1}]},identity,date);
assert.equal(positive.kind,'OFFICIAL_CLOSING_VALUE');
const collected=await collectApprovedSession({market:'XPAR',session:date,now:new Date('2026-12-05T06:00:00Z'),catalog:{mic:'XPAR',shares:[share]},official:async()=>({date,status:'SESSION_UNVERIFIED',reasonCode:'NO_EXECUTED_TRADE_EVIDENCE',sourceClose:reference}),registry:{async fetchDaily(){throw Error('No executed history');}}});
assert.equal(collected.results[0].status,'SESSION_UNVERIFIED');assert.equal(collected.results[0].bar,null);
assert.equal(reviewedSessionClose({...collected.results[0],date}).close,5.45);
console.log('Official closing observations survive failed opening/history collection without inventing trading or an opening PASS');
const {officialDailyStatus}=await import('./official-daily-status.mjs');
const savedFetch=globalThis.fetch;
try {
 globalThis.fetch=async url=>({ok:true,text:async()=>String(url).includes('getDetailedQuote')
   ? 'IMEON ENERGY Euronext Access Paris FR001400QW73 - Stock'
   : '<table><tr><th>Date</th><th>Open</th><th>High</th><th>Low</th><th>Close</th><th>Volume</th></tr><tr><td>04/12/2026</td><td>-</td><td>-</td><td>-</td><td>5.45</td><td>0</td></tr></table>'});
 const actual=await officialDailyStatus(identity,date);
 assert.equal(actual.status,'SESSION_UNVERIFIED');assert.equal(actual.sourceClose.close,5.45);
 assert.match(actual.sourceClose.sourceSha256,/^[a-f0-9]{64}$/);
}finally{globalThis.fetch=savedFetch;}
console.log('Official endpoint parsing through daily status preserves hash-bound close while last executed date remains unknown PASS');
