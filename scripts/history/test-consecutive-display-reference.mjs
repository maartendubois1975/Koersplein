import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {consecutiveDisplayReference} from './consecutive-display-reference.mjs';import {reviewedOpeningReference,dailyRow} from '../../daily-session-view.mjs';
import {sessionCalendar} from './trading-calendar.mjs';
const read=async f=>JSON.parse(await fs.readFile(f));const doc=await read('data/approved-opening-reference-reviews.json');const review=await read('research/admission/2026-12-05/consecutive-display-references.json');
assert.equal(review.results.length,8);
for(const entry of review.results){
 const {market,date,previousSession}=entry;const snapshot=await read('data/daily-sessions/'+market+'/'+date+'.json');const row=snapshot.results.find(r=>r.isin===entry.isin);
 assert.equal(row.status,'SESSION_UNVERIFIED');assert.equal(row.bar,null);
 const state={...row,date};const found=reviewedOpeningReference(doc,state,market);assert(found);assert.equal(found.open,row.sourceClose.close);assert.match(found.label,/slotreferentie als opening/);
 assert.equal(dailyRow(snapshot,{isin:entry.isin,symbol:entry.symbol,primaryMic:entry.mic},market),null);
 assert(sessionCalendar(market,previousSession).open);assert(sessionCalendar(market,date).open);
 const id={isin:entry.isin,mic:entry.mic,symbol:entry.symbol,name:entry.name};
 const options={market,session:date,identity:id,currency:'EUR',storedClose:row.sourceClose,source:{request:entry.sourceRequest,sourceUrl:entry.sourceUrl,sourceSha256:entry.officialSeriesSha256,retrievedAt:entry.observedAt,rows:[entry.previousReference,entry.sessionReference]},quote:{identityMatch:true,currency:entry.quoteCurrency??'',sourceSha256:entry.officialQuoteSha256,sourceUrl:'https://live.euronext.com/en/ajax/getDetailedQuote/'+entry.isin+'-'+entry.mic}};
 const regenerated=consecutiveDisplayReference(options);assert.equal(regenerated.observationSha256,entry.observationSha256);
 assert.equal(consecutiveDisplayReference({...options,quote:{...options.quote,identityMatch:false}}),null);
 const adjusted=structuredClone(options);adjusted.source.request.adjusted='Y';assert.equal(consecutiveDisplayReference(adjusted),null);
 assert.equal(consecutiveDisplayReference({...options,quote:{...options.quote,currency:'USD'}}),null);
 const conflict=structuredClone(options);conflict.source.rows[0].close+=1;assert.equal(consecutiveDisplayReference(conflict),null);
 const traded=structuredClone(options);traded.source.rows[1].volume=1;assert.equal(consecutiveDisplayReference(traded),null);
 for(const field of ['officialSessionSourceSha256','previousSession']){const changed=structuredClone(doc);const e=changed.results[market][date].find(r=>r.isin===entry.isin);e[field]=field==='previousSession'?'2026-11-01':'0'.repeat(64);assert.equal(reviewedOpeningReference(changed,state,market),null);}
 const changed=structuredClone(doc);changed.results[market][date].find(r=>r.isin===entry.isin).sessionReference.high=1;assert.equal(reviewedOpeningReference(changed,state,market),null);
}
console.log('Eight adjacent official display references: prior-session dates, identities, volume/currency/conflict rejection, exact source hashes and no executed candles PASS');
