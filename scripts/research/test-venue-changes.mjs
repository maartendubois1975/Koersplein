import assert from 'node:assert/strict';
import {changes,pairedCheck} from './venue-changes.mjs';

const isin='IT0005543613',lei='815600E62E0F90F1EB81';
const item={market:'XMIL',listing:'EXGM:'+isin,symbol:'RES'};
const old={isin,lei,day:'2026-12-16',mic:'EXGM',kind:'TermntdRcrd',requested:'true',end:'2026-12-11'};
const next={...old,mic:'MTAA',kind:'NewRcrd',start:'2026-12-14',end:''};
const review=events=>changes([item],events)[0];
assert.equal(review([old,next]).replacement,'MTAA');
assert.equal(review([old,next,next]).replacement,null);
assert.equal(review([next]),undefined);
for(const patch of [{day:'2026-12-17'},{start:old.end},{requested:'false'},{lei:'X'},{end:'2026-12-15'}])
  assert.equal(review([old,{...next,...patch}]).status,'END_REVIEW');
assert.equal(changes([{...item,lei:'X'}],[old,next])[0].replacement,null);
assert.throws(()=>pairedCheck([],[],review([old,next])),/TRANSFER_SCOPE/);

const header='TradingDateTime,PublicationDateTime,MifidInstrumentID,Venue,TradeUniqueIdentifier,MifidPrice,MifidQuantity,MifidPriceNotation,MifidCurrency,MmtMarketMechanism,MmtModificationIndicator,MmtNegotiationIndicator,MmtBenchMarkIndicator,MmtContributionToPrice,MmtContingentTransactionIndicator';
const time='2026-12-16T08:00:00.000000Z';
const shares=[{isin,primaryMic:'EXGM',symbol:'RES',currency:'EUR',issuerId:'LEI:'+lei},
  {isin:'IT0005439861',primaryMic:'EXGM',symbol:'ABP',currency:'EUR'}];
const lines=['',header,...shares.map((s,i)=>[time,time,s.isin,i?'EXGM':'MTAA','id'+i,10,5,'MONE','EUR',1,'-','-','-','-','-'].join(','))];
const result=pairedCheck(lines,shares,review([old,next]));
assert.equal(result.beforePairs,1);
assert.equal(result.afterPairs,2);
assert.equal(result.unchanged,1);
assert.equal(shares[0].primaryMic,'EXGM');
assert.throws(()=>pairedCheck(lines,[{...shares[0],issuerId:'wrong'}],review([old,next])),/TRANSFER_SCOPE/);

const move=review([old,next]);
const parallel={...shares[0],primaryMic:'XPAR'};
const multi=pairedCheck(lines,[parallel,...shares],move);
assert.equal(multi.unchanged,2);
assert.equal(multi.projected,result.projected);
assert.equal(multi.original,result.original);
assert.equal(parallel.primaryMic,'XPAR');
assert.throws(()=>pairedCheck(lines,[...shares,{...parallel,primaryMic:'MTAA'}],move),/TRANSFER_SCOPE/);
for(const events of [[next],[old,next,next],[old,{...next,isin:shares[1].isin}]])
  assert.throws(()=>pairedCheck(lines,shares,{...move,events}),/TRANSFER_SCOPE/);

const day='2026-12-23';
const osloItem={...item,market:'XOSL',listing:'XOSL:'+isin};
const events=[{...old,mic:'XOSL',day,end:'2026-12-17'},
  {...next,mic:'MERK',day,start:'2026-12-18'}];
const osloMove=changes([osloItem],events,day)[0];
const source={...shares[0],primaryMic:'XOSL',currency:'NOK'};
const tape=['',header,lines[2].replaceAll('2026-12-16',day).replace('MTAA','MERK').replace('EUR','NOK')];
tape.push(lines[3].replaceAll('2026-12-16',day).replace('EXGM','XOSL').replace('EUR','NOK'));
const stable={...shares[1],primaryMic:'XOSL',currency:'NOK'};
const replay=(rows,date=day)=>pairedCheck(tape,[stable,...rows],osloMove,date);
const check=replay([parallel,source]);
assert.equal(check.unchanged,2);
assert.equal(check.afterPairs,2);
assert.equal(check.beforePairs,1);
assert.equal(source.primaryMic,'XOSL');
assert.throws(()=>replay([source,{...source,symbol:'OTHER'}]),/TRANSFER_SCOPE/);
assert.throws(()=>replay([{...source,currency:'EUR'}]),/TRANSFER_SCOPE/);
assert.throws(()=>replay([source],'2026-12-22'),/TRANSFER_SCOPE/);
assert.throws(()=>replay([source],'2026-12-24'),/NOT_CLOSED/);
assert.throws(()=>replay([source],'2026-12-32'),/SESSION_DATE/);
