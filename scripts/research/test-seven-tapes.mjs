import assert from 'node:assert/strict';
import { compare, review } from './seven-tapes.mjs';

const day = '2026-12-11';
const header = 'TradingDateTime,PublicationDateTime,MifidInstrumentID,Venue,TradeUniqueIdentifier,MifidPrice,MifidQuantity,MifidPriceNotation,MifidCurrency,MmtMarketMechanism,MmtModificationIndicator,MmtNegotiationIndicator,MmtBenchMarkIndicator,MmtContributionToPrice,MmtContingentTransactionIndicator';
const share = {mic:'XAMS',isin:'NL0000852564'};
const print = (n,price,hour='08') => day+'T'+hour+':00:00.000001Z,'+day+'T17:00:00.000002Z,NL0000852564,XAMS,'+n+','+price+',20,MONE,EUR,1,-,-,-,-,-';
const first = print(1,10), last = print(2,12,'16');
const run = (...rows) => compare(['',header,...rows],'XAMS',day,[share],
  [{...share,status:'TRADED',bar:{date:day,open:10,close:12}}]);
assert.equal(run(last,first).agree,1);
assert.equal(run(first).differ,1);
assert.equal(run(first,print(3,13)).review,1);
assert.equal(run(first,first).review,1);
assert.equal(run(first.replace('EUR','USD')).review,1);
assert.equal(run(first.replace('1,-,','1,CANC,')).review,1);
assert.equal(run(first.replace('1,-,','4,-,')).noEligiblePrint,1);
assert.equal(run(first.replace(day,'2026-12-10'),last).earlier,1);
assert.throws(()=>run(first.replaceAll(day,'2026-12-10')),/DATE/);
assert.throws(()=>run(first.replace('XAMS','XPAR')),/NO_MATCH/);
assert.throws(()=>compare([], 'XAMS','2026-12-12',[share]),/NOT_CLOSED/);
const empty = await review('/missing-kp-tapes',day);
assert.equal(empty.markets.filter(m=>m.blocked).length,7);
assert.equal(empty.storedPairs,0);
assert.equal(empty.publicationApproved,false);
assert.equal(empty.modelInput,false);
await assert.rejects(review('.',day,['XOSL','XOSL']),/INVALID_MARKET/);
await assert.rejects(review('.',day,['NONE']),/INVALID_MARKET/);
assert.deepEqual((await review('/missing-kp-tapes',day,['XOSL'])).markets.map(m=>m.market),['XOSL']);

const detail=compare(['',header,first],'XAMS',day,[share,{...share,isin:'NL0000000000'}],[],true);
assert.deepEqual(detail.coverage,[
  {listing:'XAMS:'+share.isin,status:'NO_REFERENCE'},
  {listing:'XAMS:NL0000000000',status:'NO_ELIGIBLE_PRINT'}
]);
assert.equal(run(first).coverage,undefined);
assert.equal(compare(['',header,first,first],'XAMS',day,[share],[],true).coverage[0].status,'REVIEW_PRINTS');

const predecessor={...share,isin:'NL0000000000',currentListing:{
  status:'VERIFIED_SUCCESSOR',activeFromSession:day,mic:share.mic,isin:share.isin}};
assert.equal(compare(['',header,first],'XAMS',day,[predecessor]).pairs,1);
for(const change of [{activeFromSession:'2026-12-14'},{status:'REVIEW'}])
  assert.throws(()=>compare(['',header,first],'XAMS',day,[{...predecessor,
    currentListing:{...predecessor.currentListing,...change}}]),/NO_MATCH/);
