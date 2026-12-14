import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {screen,vehicle} from './central-screen.mjs';
const load=async name=>JSON.parse(await readFile('research/admission/2026-12-14/central-'+name+'.json'));
const {markets,archiveAllowed,sources}=await load('europe');
assert.equal(archiveAllowed,false);
assert.equal(new Set(sources.map(s=>s.sha256)).size,22);
assert.deepEqual(await screen(),await load('screen'));
for (const term of ['Trust','ETF','Acquisition','UCITS','SPAC','REIT','Warrant']) assert.ok(vehicle(term));
for (const [mic,total,count] of [['XWAR',2583,7],['XSWX',45451,231]]) {
  const m=markets[mic];
  assert.equal(m.observedDates.length,count);
  assert.equal(m.counts.CHECKED,total);
  assert.equal(Object.values(m.history).reduce((n,[x])=>n+x,0),total);
  assert.equal(Object.values(m.counts).reduce((a,b)=>a+b),Object.keys(m.history).length*count);
}
assert.equal(markets.XWAR.counts.ZERO_REPORTED,175);
assert.equal(markets.XPRA.isinSegmentMatches.length,30);
assert.equal(markets.XLON.exceptions['2026-12-24'],'HALF');
assert.equal(markets.XLON.exceptions['2026-12-25'],'CLOSED');
const result=spawnSync('python3',['-B','-c',`
import runpy
f=runpy.run_path('scripts/research/central-europe.py')['classify']
assert f([2,3,1,2,5,1])=='CHECKED'
assert f([2,1,1,2,5,1])=='PRICE_UNVERIFIED'
assert f([2,3,1,2,None,1])=='VOLUME_UNVERIFIED'
assert f([2,3,1,2,0,1])=='CONFLICT'
assert f([2,3,1,2,0,0])=='ZERO_REPORTED'
`],{encoding:'utf8'});
assert.equal(result.status,0,result.stderr);
console.log('Central Europe source and screening checks passed');
