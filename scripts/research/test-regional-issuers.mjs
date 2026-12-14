import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {issuer,screen,calendar} from './regional-issuers.mjs';
const proof=JSON.parse(await readFile('research/admission/2026-12-14/regional-issuers.json'));
const rows=Object.values(proof.markets).flatMap(m=>m.issuerMatches);
const selected=Object.values(proof.markets).flatMap(m=>m.activityMatches);
assert.equal(new Set(rows.map(r=>r.isin)).size,105);
assert.equal(new Set(rows.map(r=>r.lei)).size,101);
assert.equal(selected.length,13);
assert.equal(proof.repairs.length,92);
assert.equal(proof.archiveAllowed,false);
assert.equal(proof.publication,false);
for (const r of rows.filter(r=>selected.includes(r.isin)))
  assert.equal(rows.filter(x=>x.lei===r.lei).length,1);
const {isin,lei}=rows[0], now='2026-12-14T16:00:00Z';
const response={meta:{pagination:{total:1,currentPage:1,lastPage:1},goldenCopy:{publishDate:now}},
  links:{first:'https://api.gleif.org/api/v1/lei-records?filter%5Bisin%5D='+isin},
  data:[{id:lei,attributes:{lei,entity:{category:'GENERAL',status:'ACTIVE'},registration:{status:'ISSUED'}}}]};
assert.equal(issuer(response,isin,now).lei,lei);
assert.throws(()=>issuer(response,rows[1].isin,now));
assert.throws(()=>issuer(response,isin,'2026-12-13'));
response.data[0].attributes.entity.category='FUND';
assert.throws(()=>issuer(response,isin,now));
assert.ok(screen(null,lei,new Set([lei]),true).includes('APPROVED_ISSUER'));
assert.ok(screen(null,lei,new Set(),true).includes('MULTIPLE_SECURITIES'));
assert.ok(screen({issuerId:'LEI:'+lei,operatingCompanyStatus:'VERIFIED_OPERATING'},lei,new Set(),false).length);
assert.throws(()=>calendar('Handelskalender 2026','2026'));
for(const year of ['2026','2027']) {
  assert.deepEqual(proof.stuttgart.days[year+'-12-24'],['CLOSED','RESTRICTED','CLOSED']);
  assert.deepEqual(proof.stuttgart.days[year+'-01-01'],['CLOSED','CLOSED','CLOSED']);
}
console.log('Regional issuer checks passed');
