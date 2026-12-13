import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {differences} from './annual-exceptions.mjs';
import {side,build} from './peer-windows.mjs';

const read=async name=>JSON.parse(await readFile('research/admission/2026-12-13/'+name+'.json'));
const {listings}=await read('annual-exceptions');
assert.equal(listings.length,17);
assert.equal(listings.reduce((n,x)=>n+x.coverage.count,0),4098);
assert.equal(listings.reduce((n,x)=>n+(x.overlap?.count??0),0),77);
for(const x of listings){
  assert.deepEqual(x.coverage.missing,[]);
  for(const s of x.sources) assert.match(s.sha256,/^[a-f0-9]{64}$/);
  if(x.overlap) assert.deepEqual(x.overlap.differences,[]);
}
const idntt=listings.find(x=>x.symbol==='IDNTT');
assert.deepEqual(idntt.exceptions.filter(e=>e.status==='INCOMPLETE_POSITIVE'&&e.absent.includes('open')).map(e=>e.date),
  ['2026-04-09','2026-12-10']);
const date='2026-12-10',s={date,status:'POSITIVE_IN_RANGE'};
assert.equal(side(s,idntt).paired,false);
assert.equal(side(s,listings.find(x=>x.symbol==='KID')).paired,false);
assert.equal(side({...s,status:'CONFIRMED_NO_TRADE'},listings.find(x=>x.symbol==='PRY')).paired,false);
assert.deepEqual(differences([{date,open:null}],[{date,open:1}]),[{date,changed:['open']}]);
assert.deepEqual(differences([{date}],[]),[{date,changed:['missing']}]);
const report=await build();
assert.deepEqual(report,await read('peer-windows'));
const observations=report.pairs.flatMap(p=>p.observations);
assert.equal(observations.length,58);
assert.equal(observations.filter(x=>x.pairedBoth).length,44);
for(const row of observations){
  const day=report.events.find(x=>x.id===row.id).available_at.slice(0,10);
  assert.ok(!row.before||row.before.date<day);
  assert.ok(!row.after||row.after.date>day);
}
console.log('Annual exceptions PASS');
