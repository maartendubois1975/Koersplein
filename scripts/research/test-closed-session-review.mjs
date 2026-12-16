import assert from 'node:assert/strict';
import {verifyBar} from './verify-session-history.mjs';
import {compareRefresh,candidateFlags} from './closed-session-review.mjs';

const day='2026-12-16';
const instrument={mic:'XAMS',isin:'NL0000852564',currency:'EUR'};
const bar={date:day,open:11,close:12,volume:15};
const traded={status:'TRADED',bar};
const check=(bars,row=traded)=>verifyBar(instrument,row,{instrument,bars},day);
assert.equal(check([bar]),'VERIFIED');
assert.equal(check([bar,bar]),'DUPLICATE_BAR');
assert.equal(check([]),'ABSENT_BAR');
assert.equal(check([{...bar,open:12}]),'PRICE_CONFLICT');
assert.equal(check([{...bar,volume:11}]),'VOLUME_CONFLICT');
assert.equal(check([bar],{...traded,bar:{...bar,volume:null}}),'UNCONFIRMED_VOLUME');
assert.equal(check([bar],{status:'NO_TRADES'}),'UNEXPECTED_BAR');
assert.equal(check([],{status:'NO_TRADES'}),'NO_TRADES');
assert.equal(check([],null),'MISSING');
assert.equal(verifyBar(instrument,traded,{instrument:{...instrument,mic:'XPAR'},bars:[bar]},day),'ARCHIVE_IDENTITY');

const base={market:'XAMS',listing:'XAMS:NL0000852564',session:day,selection:'REGISTER',
  symbol:'A',official:'MISSING',missing:[day],observedCurrency:'EUR'};
const entry={market:base.market,listing:base.listing,symbol:'A',latest:'VERIFIED',last:day,archiveCurrency:'EUR'};
const result=compareRefresh([base],[entry],{},day);
assert.equal(result[0].newPairs,1);
assert.throws(()=>compareRefresh([base,base],[entry],{},day),/SESSION_SCOPE/);
assert.throws(()=>compareRefresh([{...base,official:'PAIR'}],[entry],{},day),/ARCHIVE_SCOPE/);
assert.throws(()=>compareRefresh([base],[{...entry,archiveCurrency:'USD'}],{},day),/ARCHIVE_CONFLICT/);
assert.throws(()=>compareRefresh([],[entry],{},day),/INCOMPLETE_ARCHIVE/);
const candidate={...base,selection:'CANDIDATE',tapeHash:'hash'};
const input={scope:'CANDIDATE_DAILY_REVIEW',market:'XAMS',session:day,companies:1,
  review:{market:'XAMS',session:day,publicationApproved:false,status:'REVIEWED',
    counts:{TRADED:0,NO_TRADES:0,SESSION_UNVERIFIED:1},provenance:{tapeCsvSha256:'hash'},
    noTradeListings:[],unresolved:[{...instrument,symbol:'A'}]}};
assert.equal(compareRefresh([candidate],[],{XAMS:input},day)[0].newPairs,0);
assert.throws(()=>candidateFlags([{...candidate,symbol:'B'}],input,day),/CANDIDATE_LISTING/);
assert.throws(()=>candidateFlags([{...candidate,tapeHash:'changed'}],input,day),/CANDIDATE_EVIDENCE/);
assert.throws(()=>candidateFlags([base],input,day),/CANDIDATE_SCOPE/);
