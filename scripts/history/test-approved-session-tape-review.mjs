import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import {join} from 'node:path';
import {reviewApprovedSessionTapes} from './review-approved-session-tapes.mjs';
const dataDir=await fs.mkdtemp(join(os.tmpdir(),'kp-tape-automation-test-'));
try {
 await fs.mkdir(join(dataDir,'daily-sessions/XPAR'),{recursive:true});
 const current=JSON.parse(await fs.readFile('data/daily-sessions/XPAR/2026-12-04.json'));
 const previous=await fs.readFile('data/daily-sessions/XPAR/2026-12-03.json');
 const file=join(dataDir,'daily-sessions/XPAR/2026-12-04.json');
 await fs.writeFile(file,JSON.stringify(current));
 let calls=0;
 const options={dataDir,now:new Date('2026-12-05T07:00:00Z'),markets:['XPAR'],download:async()=>{calls++;}};
 const none=await reviewApprovedSessionTapes(options);assert.equal(calls,0);assert.equal(none.markets.length,0);
 const originals=current.results.filter(r=>r.evidence?.verification==='OFFICIAL_ZERO_VOLUME_AND_DATED_TRADE_TAPE');
 assert.equal(originals.length,4);
 const changed={...current,results:current.results.map(r=>originals.includes(r)?r.priorUnverifiedEvidence:r)};
 await fs.writeFile(file,JSON.stringify(changed));
 const missing=await reviewApprovedSessionTapes(options);assert.equal(calls,0);assert.equal(missing.markets[0].status,'PREVIOUS_ARCHIVE_MISSING');
 await fs.writeFile(join(dataDir,'daily-sessions/XPAR/2026-12-03.json'),previous);
 const unavailable=await reviewApprovedSessionTapes({...options,download:async()=>{calls++;throw Error('HTTP 503');}});
 assert.equal(unavailable.markets[0].status,'REVIEW_UNAVAILABLE');assert.equal(await fs.readFile(file,'utf8'),JSON.stringify(changed));
 const ready=await reviewApprovedSessionTapes({...options,review:async args=>{assert.equal(args.market,'XPAR');assert.equal(args.session,'2026-12-04');assert.equal(args.apply,true);return {actions:originals.map(after=>({after})),blocked:[],archive:{errors:[],conflicts:[]}};}});
 assert.equal(ready.markets[0].recovered,4);assert.equal(ready.markets[0].status,'REVIEWED');
 assert.equal(calls,2);
 const status=JSON.parse(await fs.readFile(join(dataDir,'session-tape-review-status.json')));assert.equal(status.markets[0].tape.csvSha256,originals[0].evidence.tapeCsvSha256);
}finally{await fs.rm(dataDir,{recursive:true,force:true});}
console.log('Same-run optional tape recovery: no requests without targets/prior session, independent failure, exact session and audit hashes PASS');
