// Offline only. Never print captured content or derive admission from a page.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {issuerPages} from './issuer-activities.mjs';
import {digest} from './verify-session-history.mjs';

export function verifyBatch(delta,pages,load){
  const seen=new Set();
  let files=0;
  for(const row of delta){
    const matches=pages.filter(p=>['market','isin','symbol','unit','kind'].every(k=>p[k]===row[k]));
    if(matches.length!==1||row.market!=='XLON'||row.newPairs!==0||
       !/^[A-Z0-9][A-Z0-9.]*$/.test(row.symbol)||seen.has(row.symbol)) throw Error('BATCH_BINDING');
    seen.add(row.symbol);
    const [page]=matches;
    if(page.primary&&page.secondary) throw Error('CONFLICTING_VENUES');
    if(row.task==='CHECK_DAILY_SOURCE'&&(!page.primary||page.primary.market!==row.segment||
      page.primary.symbol!==row.symbol)) throw Error('MISSING_DECLARATION');
    for(const proof of [page,page.primary??page.secondary].filter(Boolean)){
      const {url,bytes}=load(row.symbol+(proof===page?'':'p'));
      if(!url.startsWith('https://')||url!==proof.url||!bytes.length||
        createHash('sha256').update(bytes).digest('hex')!==proof.sha256) throw Error('BATCH_CAPTURE');
      files++;
    }
  }
  return {listings:seen.size,files,storedPairs:0};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const json=p=>JSON.parse(readFileSync(p));
  const root=process.argv[2];
  const delta=json(join(root,'Delta.json'));
  if(digest(delta)!==json('research/admission/2026-12-20/selection-delta.json').detailsSha256)
    throw Error('DELTA_DRIFT');
  console.log(verifyBatch(delta,issuerPages(),name=>({
    url:readFileSync(join(root,name+'.url'),'utf8'),bytes:readFileSync(join(root,name))
  })));
}
