import {confirmedAim} from './issuer-activities.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {issuerPages,review,segmentCoverage,verifiedRename} from './issuer-activities.mjs';
const proofs=issuerPages();
const p=proofs.find(r=>r.symbol==='AYM');
const row={lei:p.lei,market:p.market,isin:p.isin,symbol:p.symbol,unit:p.unit,segment:'AIM',name:p.legalName,
  legalName:p.legalName,after:[p.lei],registry:'REGISTRY_MATCH',next:'VERIFY_ACTIVITY_AND_PRIMARY'};
const line={ISIN:p.isin,TIDM:p.symbol,'Trading Currency':p.unit,'LSE Market':'AIM',
  'Issuer Name':p.legalName,'FCA Listing Category':null};
const check=(evidence=[p],lines=[line],r=row)=>review([r],lines,evidence)[0];
assert.equal(check().next,'CHECK_DAILY_SOURCE');
assert.equal(check().admitted,false);
assert.equal(check().storedPairs,0);
assert.equal(check([]).next,row.next);
assert.equal(check([{...p,primary:null}]).next,'CHECK_PRIMARY');
assert.equal(check([{...p,primary:{...p.primary,url:'https://example.org'}}]).next,'CHECK_PRIMARY');
assert.equal(check([p],[line,line]).next,'LINE_REVIEW');
assert.equal(check([p],[{...line,'Trading Currency':'GBP'}]).next,'LINE_REVIEW');
assert.throws(()=>check([{...p,lei:'other'}]));
assert.throws(()=>check([{...p,sha256:''}]));
assert.throws(()=>check([p,p]));
for(const [category,state] of [
  ['Closed-ended investment funds','FUND'],['Equity shares (shell companies)','SHELL'],
  ['Equity shares (international commercial companies secondary listing)','SECONDARY'],
  ['Debt and debt-like securities','DEBT'],['new category','CATEGORY_REVIEW']])
  assert.equal(check([p],[{...line,'FCA Listing Category':category}]).next,state);
const fund=proofs.find(r=>r.kind==='INVESTMENT');
assert.equal(check([fund],[],{...fund,registry:'REGISTRY_MATCH',after:[fund.lei]}).next,'INVESTMENT');
const declarations=proofs.filter(x=>x.primary);
assert.equal(declarations.length,86);
for(const item of declarations){
  const candidate={...row,lei:item.lei,isin:item.isin,after:[item.lei],symbol:item.symbol,unit:item.unit,
    legalName:item.legalName,name:item.legalName};
  const listing={...line,ISIN:item.isin,TIDM:item.symbol,'Trading Currency':item.unit,'Issuer Name':item.legalName};
  if(item.kind==='INVESTMENT'){
    assert.equal(item.symbol,'DUKE');
    assert.equal(check([item],[listing],candidate).next,'INVESTMENT');
    assert.equal(check([item],[listing],candidate).admitted,false);
    continue;
  }
  assert.equal(check([item],[listing],candidate).next,'CHECK_DAILY_SOURCE');
  for(const change of [{sha256:'a'.repeat(64)},{basis:'different'},{market:'MAIN MARKET'}])
    assert.equal(check([{...item,primary:{...item.primary,...change}}],[listing],candidate).next,'CHECK_PRIMARY');
  assert.equal(check([item],[],candidate).next,'LINE_REVIEW');
  assert.equal(check([item],[listing],{...candidate,next:'VERIFY_ISSUER'}).next,'VERIFY_ISSUER');
}
for(const delta of [{lei:'OTHER'},{after:[p.lei,'OTHER']}]){
  assert.throws(()=>check([p],[line],{...row,...delta}),/PROOF_MISMATCH/);
}
assert.throws(()=>check([{...p,observed:'2026-12-19'}]),/PROOF_MISMATCH/);
for(const item of proofs.filter(x=>x.market==='XSWX')){
  const swiss={...item,registry:'REGISTRY_MATCH',after:[item.lei],next:row.next};
  const reviewed=check([item],[],swiss);
  assert.equal(reviewed.next,item.kind==='ACTIVITY'?'CHECK_PRIMARY':item.kind);
  assert.equal(reviewed.admitted,false);
}
const classes=proofs.filter(x=>x.legalName==='The Swatch Group AG');
assert.equal(classes.length,2);
const listings=classes.map(x=>({market:x.market,isin:x.isin,unit:x.unit,segment:'Mid & Small Cap Shares',
  lei:x.lei,after:[x.lei],legalName:x.legalName,registry:'REGISTRY_MATCH',next:row.next}));
const [both]=segmentCoverage(review(listings,[],classes));
assert.equal(both.activityLines,2);
assert.equal(both.activityIssuers,1);
assert.equal(both.awaitingPrimary,2);
assert.equal(both.awaitingDailySource,0);
const [one]=segmentCoverage(review(listings,[],classes.slice(0,1)));
assert.equal(one.awaitingActivityAndPrimary,1);
assert.equal(one.awaitingPrimary,1);
assert.throws(()=>review(listings,[],[classes[0],classes[0]]),/UNBOUND_EVIDENCE/);
assert.throws(()=>review(listings,[],[classes[0],{...classes[1],lei:'OTHER'}]),/SHARED_ISSUER_SOURCE/);
const [mixed]=segmentCoverage([...review(listings,[],classes.slice(0,1)),
  ...['VERIFY_ISSUER','REVIEW_LISTING','REVIEW_LISTING'].map(next=>({segment:listings[0].segment,next}))]);
assert.deepEqual(mixed.tasks,{CHECK_PRIMARY:1,VERIFY_ACTIVITY_AND_PRIMARY:1,VERIFY_ISSUER:1,REVIEW_LISTING:2});
assert.equal(Object.values(mixed.tasks).reduce((x,y)=>x+y,0),mixed.lines);
const axv=proofs.find(x=>x.symbol==='AXV');
const [change]=JSON.parse(readFileSync('research/admission/2026-12-18/uk-name-changes.json'));
const renamed={...row,isin:axv.isin,unit:axv.unit,lei:axv.lei,after:[axv.lei],symbol:'AXV',
  legalName:axv.legalName,name:'AXIES VENTURES PLC'};
const renamedLine={...line,ISIN:axv.isin,TIDM:'AXV','Trading Currency':axv.unit,'Issuer Name':renamed.name};
assert.equal(check([axv],[renamedLine],renamed).next,'CHECK_DAILY_SOURCE');
assert.equal(check([], [renamedLine],renamed).next,'CHECK_LEGAL_NAME');
assert.equal(check([{...axv,primary:null}],[renamedLine],renamed).next,'CHECK_LEGAL_NAME');
for(const patch of [{previousUntil:'2026-12-01'},{current:'OTHER PLC'},{number:'00000000'},
  {sha256:''},{declarationSha256:'a'.repeat(64)},{lei:'OTHER'}])
  assert.equal(verifiedRename(renamed,axv,[{...change,...patch}]),false);
assert.equal(verifiedRename(renamed,axv,[change,change]),false);
const mandate=proofs.find(x=>x.kind==='PUBLIC_MANDATE');
assert.equal(mandate.legalName,'Schweizerische Nationalbank');
const bank={...mandate,registry:'REGISTRY_MATCH',after:[mandate.lei],next:row.next};
assert.equal(check([mandate],[],bank).next,'PUBLIC_MANDATE');
assert.throws(()=>check([{...p,kind:'PUBLIC_MANDATE'}]),/ACTIVITY_EVIDENCE_CHANGED/);
const investorProof=proofs.find(x=>x.market==='XLON'&&x.kind==='INVESTMENT');
assert.equal(check([investorProof],[],{...investorProof,segment:'AIM',registry:'REGISTRY_MATCH',after:[investorProof.lei],next:row.next}).next,'LINE_REVIEW');
assert.throws(()=>check([{...p,kind:'UNKNOWN'}]),/PROOF_MISMATCH/);
const secondary=proofs.find(x=>x.symbol==='BZT').secondary;
assert.equal(check([{...p,secondary}]).next,'CHECK_SECONDARY_VENUE');
assert.equal(check([{...p,secondary}],[]).next,'LINE_REVIEW');
assert.throws(()=>check([{...p,secondary:{...secondary,sha256:''}}]),/SECONDARY_EVIDENCE/);
assert.equal(proofs.filter(x=>x.observed==='2026-12-19').length,106);
for(const name of ["'A'NON.V ORD 25P",'6% CNV CUM PRF 60P','CNV PFD ORD 100P','NON-VOTING ORD']){
  const special={...line,'Instrument Name':name};
  assert.equal(check([p],[special]).next,'CHECK_SHARE_RIGHTS');
  assert.equal(check([p],[special],{...row,next:'VERIFY_ISSUER'}).next,'VERIFY_ISSUER');
  assert.equal(check([p],[special,special]).next,'LINE_REVIEW');
}
assert.equal(check([p],[{...line,'Instrument Name':'ORD 25P'}]).next,'CHECK_DAILY_SOURCE');
assert.equal(check([{...p,secondary:{...secondary,symbol:null}}]).next,'CHECK_SECONDARY_VENUE');

for(const mention of proofs.filter(x=>x.tradingVenue)){
  const candidate={...mention,name:mention.legalName,after:[mention.lei],segment:'AIM',registry:'REGISTRY_MATCH',next:row.next};
  const listing={...line,ISIN:mention.isin,TIDM:mention.symbol,'Trading Currency':mention.unit,'Issuer Name':mention.legalName};
  const evaluate=delta=>check([{...mention,...delta}],[listing],candidate);
  assert.equal(evaluate({}).next,'CHECK_EXCLUSIVITY');
  for(const delta of [{primary:p.primary},{tradingVenue:null},{secondary}])
    assert.throws(()=>evaluate(delta),/TRADING_VENUE_EVIDENCE/);
  for(const change of [{market:'OTHER'},{symbol:'OTHER'},{sha256:'a'.repeat(64)},{url:'https://example.org'},
      {admittedOn:'2016-06-20'},{admittedOn:'2026-02-30'}])
    assert.throws(()=>evaluate({tradingVenue:{...mention.tradingVenue,...change}}),/TRADING_VENUE_EVIDENCE/);
}
for(const change of [{kind:'INVESTMENT'},{activity:'other'},{url:'https://example.org'},{sha256:'0'.repeat(64)}])
  assert.throws(()=>check([{...p,...change}]),/ACTIVITY_EVIDENCE_CHANGED/);

const transfer=proofs.find(x=>x.symbol==='CML');
const moved={...transfer,after:[transfer.lei],segment:'AIM'};
assert.equal(confirmedAim(moved,transfer,'2021-09-03'),true);
for(const date of ['2021-09-02','2026-02-29','2026-12-20',null,''])
  assert.equal(confirmedAim(moved,transfer,date),false);
for(const effectiveFrom of [undefined,'2021-09-02','2021-02-29',null])
  assert.equal(confirmedAim(moved,{...transfer,primary:{...transfer.primary,effectiveFrom}}),false);
assert.equal(confirmedAim(row,p,'2026-12-17'),false);
assert.equal(confirmedAim({...moved,after:[transfer.lei,'other']},transfer),false);

const dual=proofs.find(x=>x.symbol==='BZT');
const dualRow={...dual,name:dual.legalName,segment:'AIM',registry:'REGISTRY_MATCH',after:[dual.lei],next:row.next};
for(const replacement of [null,{...dual.secondary,venue:'OTHER'}])
  assert.throws(()=>check([{...dual,secondary:replacement}],[],dualRow),/SECONDARY_EVIDENCE/);
