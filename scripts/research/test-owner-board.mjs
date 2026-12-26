import {ownerBoard} from './owner-board.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {get} from 'node:https';
import assert from 'node:assert/strict';
const cwd=mkdtempSync(tmpdir()+'/board-');
const ssl=args=>execFileSync('openssl',args.split(' '),{cwd,stdio:'ignore'});
const read=name=>readFileSync(cwd+'/'+name);
let server;
try{
  ssl('req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 1 -subj /CN=CA -addext basicConstraints=critical,CA:TRUE -keyout ca.key -out ca');
  const ca=read('ca');
  function issue(name){
    ssl('req -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -subj /CN=localhost -keyout '+name+'.key -out req');
    ssl('x509 -req -in req -CA ca -CAkey ca.key -CAcreateserial -days 1 -out '+name);
    return {key:read(name+'.key'),cert:read(name)};
  }
  const owner=issue('owner'),other=issue('other');
  server=ownerBoard({...issue('server'),ca,owner:owner.cert},'private',[{market:'XAMS',date:'2026-12-21',total:3,pairs:2,noTrades:1,review:0,absent:0,raw:'secret'}]);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  function visit(credentials,path='/'){
    return new Promise((resolve,reject)=>get({host:'127.0.0.1',servername:'localhost',
      port:server.address().port,agent:false,path,ca,...credentials,
      headers:{'X-Forwarded-User':'owner'}},res=>{
      let body='';
      res.on('data',chunk=>body+=chunk);
      res.on('end',()=>resolve([res.statusCode,body,res.headers['cache-control']]));
    }).on('error',reject));
  }
  assert.deepEqual(await visit(owner),[200,'private','private, no-store']);
  await assert.rejects(visit({}),/certificate required|reset|hang up/i);
  for(const path of ['/api/coverage','/data/coverage.json','/charts/coverage.svg']){
    const [status,body,cache]=await visit(owner,path);
    assert.equal(status,200);
    assert.equal(cache,'private, no-store');
    assert.match(body,/XAMS/);
    assert.ok(!body.includes('secret'));
    assert.equal((await visit(owner,path+'?share=1'))[0],404);
    assert.deepEqual(await visit(other,path),[403,'','private, no-store']);
    await assert.rejects(visit({},path),/certificate required|reset|hang up/i);
  }
  for(const path of ['/','/data/file','/api','/?share=1']){
    assert.deepEqual(await visit(other,path),[403,'','private, no-store']);
    if(path!=='/')assert.equal((await visit(owner,path))[0],404);
  }
}finally{
  server?.close();
  rmSync(cwd,{recursive:true});
}
