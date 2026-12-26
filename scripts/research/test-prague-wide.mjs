import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pragueSheet,replayPrague} from './prague-wide.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync('data/euronext-prague.json'),catalog=JSON.parse(raw);
const date='2026-12-18',now=new Date('2026-12-18T22:00:00Z');
const fixture=day=>execFileSync('python3',['-c',`
import io,zipfile,sys
buf=io.BytesIO()
ids=[sys.argv[1],"CZ0000000000"]
with zipfile.ZipFile(buf,"w") as z:
    for kind,tail in [("BO","1.00,2.00,1.00,2.00,1,2.00,1"),("AK","2.00,0,0,0,0,1,2.00,2026/12/${day},A,A,A,1.00,2.00,1.00,1")]:
        z.writestr(kind+"2612${day}.csv","".join(i+",Test,BIC,2026/12/${day},"+tail+"\\n" for i in ids))
sys.stdout.buffer.write(buf.getvalue())
`,catalog.shares[0].isin]);
const bytes=fixture('18');
const record={market:'XPRA',source:'https://ftp.pse.cz/results.ak/pl261218.zip',
  session:date,inventory:hash(raw),sha256:hash(bytes)};
const run=(patch={},time=now,prior={sources:[]})=>
  pragueSheet(date,{bytes,record:{...record,...patch}},time,catalog,hash(raw),prior);
const r=run();
assert.equal(r.review[0].status,'MATCH_PENDING_ADMISSION');
assert.equal(r.review.filter(s=>s.status==='MISSING_ROW').length,29);
assert.equal(r.unbound,1);
assert.deepEqual(r.evidence.outside.checks,{MATCH_PENDING_ADMISSION:1});
assert.equal(r.evidence.archiveWrite,false);
assert.throws(()=>run({},new Date('2026-12-18T18:14:59Z')),/XPRA_WINDOW/);
for(const patch of [{source:'RE.zip'},{source:'Results.old'},{session:'2026-12-17'},{sha256:'bad'},{inventory:'bad'}])
  assert.throws(()=>run(patch),/XPRA_EVIDENCE/);
assert.throws(()=>run({},now,JSON.parse(readFileSync('research/admission/2026-12-19/prague-window.json'))),/XPRA_CHANGED/);
assert.throws(()=>pragueSheet(date,{bytes,record,extension:'package.json'},now,catalog,hash(raw),{sources:[]}),/XPRA_PACKAGE/);
const older=fixture('16'),session='2026-12-16',later=new Date('2026-12-21T16:00Z');
const packet={bytes:older,record:{...record,session,source:record.source.replace('218.zip','216.zip'),sha256:hash(older)}};
assert.throws(()=>pragueSheet(session,packet,later,catalog,hash(raw),{sources:[]}),/XPRA_WINDOW/);
const replay=replayPrague(session,packet,later);
assert.equal(replay.review[0].status,'MATCH_PENDING_ADMISSION');
assert.equal(replay.evidence.archiveWrite,false);
assert.deepEqual(replay.evidence.missingArchive,['automatedAccess','businessRetention']);
assert.throws(()=>replayPrague(date,{bytes,record},later),/XPRA_CHANGED/);
assert.throws(()=>replayPrague('2026-12-20',packet,later),/XPRA_WINDOW/);
assert.throws(()=>replayPrague('2026-12-21',packet,later),/XPRA_WINDOW/);
const {inspectResponse}=await import('./closed-day-download.mjs');
const day='2026-12-21',after=new Date('2026-12-21T22:00:00Z');
const response=(file='pl261221.zip',data=fixture('21'))=>({
  url:'https://ftp.pse.cz/results.ak/'+file,status:200,redirected:false,headers:new Headers(),body:[data]
});
const checked=await inspectResponse('XPRA',day,response(),after);
assert.equal(checked.counts.MATCH_PENDING_ADMISSION,1);
assert.equal(checked.archiveWrite,false);
for(const file of ['RE.zip','Results.old','pl261218.zip'])
  await assert.rejects(inspectResponse('XPRA',day,response(file),after),/DAY_RESPONSE/);
await assert.rejects(inspectResponse('XPRA',day,response(undefined,bytes),after),/XPRA_PACKAGE/);
await assert.rejects(inspectResponse('XPRA',day,response(),new Date(+after-1)),/DAY_PENDING/);
