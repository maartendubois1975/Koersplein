import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pendingTapes} from './pending-tapes.mjs';

const reports = ['seven-tapes','six-current','oslo-current'].map(name=>
  JSON.parse(readFileSync('research/admission/2026-12-15/'+name+'.json','utf8')));
const now = new Date('2026-12-15T21:00Z');
const full = pendingTapes(now,reports);
assert.equal(full.length,7);
assert.ok(full.every(row=>!row.pending.length));
assert.deepEqual(pendingTapes(now,[...reports,reports[0]]),full);
assert.deepEqual(pendingTapes(now,reports.slice(0,2)).filter(r=>r.pending.length).map(r=>r.market),['XOSL']);
assert.ok(pendingTapes(new Date('2026-12-16T21:00Z'),reports).every(r=>r.pending.join()==='2026-12-16'));
assert.ok(pendingTapes(new Date('2026-12-14T21:00Z'),[]).every(r=>r.dates.join()==='2026-12-11,2026-12-14'));
assert.throws(()=>pendingTapes(new Date('2026-12-15T10:00Z'),reports),/INVALID_TAPE/);
assert.throws(()=>pendingTapes(now,[{...reports[0],modelInput:true}]),/INVALID_SCOPE/);
const copy = structuredClone(reports);
copy[1].markets[0].csvSha256 = reports[0].markets[0].csvSha256;
assert.throws(()=>pendingTapes(now,copy),/TAPE_CONFLICT/);
