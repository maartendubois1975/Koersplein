import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pragueSheet} from './prague-wide.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=readFileSync('data/euronext-prague.json'),catalog=JSON.parse(raw);
const date='2026-12-18',now=new Date('2026-12-18T22:00:00Z');
const bytes=execFileSync('python3',['-c',`
import io,zipfile,sys
buf=io.BytesIO()
ids=[sys.argv[1],"CZ0000000000"]
with zipfile.ZipFile(buf,"w") as z:
    for kind,tail in [("BO","1.00,2.00,1.00,2.00,1,2.00,1"),("AK","2.00,0,0,0,0,1,2.00,2026/12/18,A,A,A,1.00,2.00,1.00,1")]:
        z.writestr(kind+"261218.csv","".join(i+",Test,BIC,2026/12/18,"+tail+"\\n" for i in ids))
sys.stdout.buffer.write(buf.getvalue())
`,catalog.shares[0].isin]);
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
