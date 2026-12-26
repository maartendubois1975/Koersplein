import {strict as assert} from 'node:assert';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,statSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sync,lookup} from './private-pairs.mjs';

const root=mkdtempSync(join(tmpdir(),'pairs-'));
const date=new Date('2026-12-26T14:00:00Z');
const sum=(r,k)=>Object.values(r).reduce((n,s)=>n+s[k],0);
try{
  await assert.rejects(sync('.',date),/PRIVATE_DIRECTORY/);
  chmodSync(root,0o755);
  await assert.rejects(sync(root,date),/PRIVATE_ACCESS/);
  chmodSync(root,0o700);
  const a=await sync(root,date),b=await sync(root,date);
  assert(sum(a,'indexed')>0);
  assert.equal(sum(b,'indexed'),0);
  assert.equal(sum(a,'indexed'),sum(b,'existing'));
  const file=join(root,'approved-pairs.sqlite');
  assert.equal(statSync(file).mode&0o077,0);
  const db=new DatabaseSync(file);
  try{
    const rows=db.prepare('SELECT listing,session FROM pairs').all();
    for(const r of rows)assert(lookup(db,r.listing,r.session));
    assert.equal(lookup(db,rows[0].listing,'1900-01-01'),null);
    assert.throws(()=>lookup(db,'../invalid',''),/LISTING/);
    const {listing,session}=rows[0];
    db.prepare("UPDATE pairs SET proof='invalid' WHERE listing=? AND session=?").run(listing,session);
    assert.throws(()=>lookup(db,listing,session),/ARCHIVE_CHANGED/);
    const c=await sync(root,date);
    assert(Object.values(c).some(s=>s.blocked.some(([d,e])=>d===session&&e==='CONFLICT')));
    assert.throws(()=>lookup(db,listing,session),/ARCHIVE_CHANGED/);
  }finally{db.close();}
}finally{rmSync(root,{recursive:true,force:true});}
console.log('Private index replay, access and conflict protection passed');
