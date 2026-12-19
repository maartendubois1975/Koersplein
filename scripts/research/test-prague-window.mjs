import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pragueWindow} from './prague-window.mjs';

execFileSync('python3',['-B','scripts/research/test_prague_daily.py']);
const report=JSON.parse(readFileSync('research/admission/2026-12-19/prague-window.json'));
const days=report.sources.map((s,i)=>({...s,listings:Object.fromEntries(report.listings.map(
  row=>[row.isin,row.sessions[i]]))}));
const now=new Date('2026-12-18T22:01Z');
assert.throws(()=>pragueWindow(days,new Date('2026-12-18T18:15Z')),/XPRA_SCOPE/);
assert.deepEqual(pragueWindow(days,now),report);
assert.throws(()=>pragueWindow(days,new Date('2026-12-18T18:14Z')),/XPRA_SCOPE/);
assert.throws(()=>pragueWindow([...days].reverse(),now),/XPRA_SCOPE/);
assert.throws(()=>pragueWindow([days[0],{...days[1],source:'RE.zip'}],now),/XPRA_SCOPE/);
assert.throws(()=>pragueWindow([days[0],{...days[1],listings:{}}],now),/XPRA_SCOPE/);
