import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mock} from 'node:test';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {replayNordic,orderBooks,currencies} from './nordic-wide.mjs';
import {inspectInbox} from './private-session-inbox.mjs';
const now=new Date('2026-12-23T23:00Z'),date='2026-12-21';
mock.timers.enable({apis:['Date'],now:+now});
const dir=mkdtempSync('/tmp/extra-books-');
const hash=b=>createHash('sha256').update(b).digest('hex');
try{
  for(const [mic,growth] of Object.entries({XSTO:'SSME',XCSE:'DSME',XHEL:'FSME',XICE:'FNIS'})){
    const {books,inventory}=orderBooks(mic);
    const lines=[mic,growth,mic].map((market,i)=>({market,date,isin:'DE0007164600',symbol:'TEST',
      book:'TX987654321'+i,segment:i===1?'FIRST_NORTH':'SMALL_CAP',currency:currencies[mic]}));
    const rows=lines.slice(0,2).map(({market,...fields})=>{
      const line={...fields,mic:market};
      return {...line,kind:'OFFICIAL_DAY',open:'1',close:'2',volume:'100',
        auction:{...line,type:'OPENING_AUCTION',state:'EXECUTED',quantity:10,value:'1'},
        gcf:{...line,feed:'GCF',type:'ORDER_BOOK_SUMMARY',field:'OFFICIAL_CLOSE',transition:'POST_TRADE',value:'2'}};
    });
    const bytes=Buffer.from(JSON.stringify(rows));
    const ref=(lines,b=bytes)=>Buffer.from(JSON.stringify({mic,inventory,inputSha256:hash(b),lines,
      linesSha256:hash(JSON.stringify(lines))}));
    const check=(rows)=>{const b=Buffer.from(JSON.stringify(rows));
      return replayNordic(mic,b,now,ref(lines,b)).sessions[0].additional.map(r=>r.status);};
    assert.deepEqual(check([...rows,rows[0]]),['DUPLICATE','PAIR_REQUIRES_PROOF','MISSING']);
    assert.deepEqual(check([{...rows[0],currency:'USD'},{...rows[1],volume:null}]),
      ['IDENTITY_CONFLICT','VOLUME_UNCONFIRMED','MISSING']);
    for(const patch of [{book:books.keys().next().value},{market:growth},{currency:'USD'},{date:'2026-12-22'}])
      assert.throws(()=>replayNordic(mic,bytes,now,ref([{...lines[0],...patch}])),/EXTRA_BOOK_SCOPE/);
    assert.throws(()=>replayNordic(mic,bytes,now,ref(lines,'altered')),/BOOK_REFERENCE/);
    writeFileSync(dir+'/'+mic+'.json',bytes,{mode:0o600});
    writeFileSync(dir+'/'+mic+'.books.json',ref(lines),{mode:0o600});
  }
  const report=await inspectInbox(dir,now);
  assert.deepEqual(report.rejected,[]);
  for(const mic of Object.keys(currencies)){
    const s=report.markets[mic].sessions.at(-1);
    assert.equal(s.unbound,2);
    assert.equal(s.extra.bothPendingProof,2);
    assert.equal(s.extra.counts.MISSING,1);
    assert.equal(s.status,'UNARCHIVED');
  }
  assert.equal(report.newPairs,0);
  assert.equal(report.archiveWrite,false);
}finally{rmSync(dir,{recursive:true});mock.timers.reset();}
