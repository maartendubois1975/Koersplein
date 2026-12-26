import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {mkdtempSync,writeFileSync,symlinkSync,chmodSync,rmSync} from 'node:fs';
import {fixture} from './fixture-baltic.mjs';
import {inspectInbox} from './private-session-inbox.mjs';
const now=new Date('2026-12-30T12:00Z');
mock.timers.enable({apis:['Date'],now:now.getTime()});
const dir=mkdtempSync('/tmp/private-replay-');
const put=(name,data)=>writeFileSync(dir+'/'+name,data,{mode:0o600});
try{
  for(const date of ['2026-12-21','2026-12-22']){
    const {bytes,record}=fixture(date);
    put('BALT@'+date+'.bin',bytes);
    put('BALT@'+date+'.bin.json',JSON.stringify(record));
  }
  put('XMAD@2026-12-21.bin','private content');
  put('XMAD@2026-12-21.bin.json','private content');
  put('XMAD@2026-12-31.bin','future');
  symlinkSync('XMAD@2026-12-21.bin',dir+'/XHEL.json');
  chmodSync(dir+'/BALT@2026-12-22.bin',0o644);
  const report=await inspectInbox(dir,now);
  assert.deepEqual(report.rejected.map(r=>r.id),['BALT@2026-12-22','XMAD@2026-12-21','XHEL']);
  for(const mic of ['XTAL','XRIS','XLIT'])
    assert.equal(report.markets[mic].sessions.at(-1).status,'UNARCHIVED');
  assert.equal(report.newPairs,0);
  assert.equal(report.archiveWrite,false);
  assert.ok(!JSON.stringify(report).includes('private content'));
  chmodSync(dir,0o755);
  await assert.rejects(inspectInbox(dir,now),/PRIVATE_DIRECTORY/);
}finally{rmSync(dir,{recursive:true});mock.timers.reset();}
