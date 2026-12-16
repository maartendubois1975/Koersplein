import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {classify,identifiers,verifyTransfer} from './issuer-changes.mjs';

const lei='815600E62E0F90F1EB81',isin='IT0005543613';
const response={meta:{pagination:{currentPage:1,lastPage:1,total:1},goldenCopy:{publishDate:'2026-12-16'}},
  links:{first:'https://api.gleif.org/api/v1/lei-records/'+lei+'/isins'},data:[{type:'isins',attributes:{lei,isin}}]};
assert.deepEqual(identifiers(response,lei),[isin]);
assert.throws(()=>identifiers({...response,data:[]},lei),/GLEIF_SCOPE/);
assert.throws(()=>identifiers({...response,links:{first:'https://example.org/'}},lei),/GLEIF_SCOPE/);
const event={lei,isin,mic:'MTAA',kind:'NewRcrd',day:'2026-12-16',start:'2026-12-14',requested:'true'};
assert.equal(classify(event,[event]).scope,'SAME_LISTING');
assert.equal(classify(event,[{...event,mic:'EXGM'}]).scope,'OTHER_VENUE');
assert.equal(classify({...event,end:'2026-12-15'},[]).timing,'END_REVIEW');
assert.equal(classify({...event,start:'2027-01-01'},[]).timing,'FUTURE');
assert.equal(classify(event,[{...event,isin:'NL0000852564'}]).scope,'OTHER_INSTRUMENT');
const change={listing:'EXGM:'+isin,replacement:'MTAA',symbol:'RES',events:[event],status:'TRANSFER_REVIEW'};
const share={isin,primaryMic:'EXGM',issuerId:'LEI:'+lei,symbol:'RES'};
const fields=[['Market/Segment','Euronext STAR Milan'],['Isin Code',isin],['Alphanumeric Code','RES']];
const page=fields.map(([k,v])=>'<strong>'+k+'</strong></span></td><td><span>'+v+'</span>').join('')+
  '<a href="https://www.borsaitaliana.it/borsa/azioni/scheda/'+isin+'-MTAA.html?lang=en">';
const parse=input=>JSON.parse(execFileSync('python3',['scripts/research/borsa-listing.py',isin],{input,stdio:'pipe'}));
const meta=parse(page);
assert.throws(()=>parse(page+page));
assert.throws(()=>parse(page.replace(isin,'NL0000852564')));
assert.equal(verifyTransfer(change,meta,share,[isin]).admitted,false);
for(const patch of [{symbol:'OTHER'},{mic:'EXGM'},{segment:'Other'}])
  assert.throws(()=>verifyTransfer(change,{...meta,...patch},share,[isin]),/TRANSFER_MISMATCH/);
