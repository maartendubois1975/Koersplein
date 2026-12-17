import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {parsePage} from './nordic-main.mjs';

const read=file=>JSON.parse(readFileSync(file));
const key=r=>[r.market,r.mic,r.isin].join(':');
export function checkCurrency(row,sources){
  const found=sources.filter(s=>key(s)===key(row));
  if(!found.length) return 'NO_SOURCE';
  if(found.length!==1||found[0].symbol!==row.symbol) return 'IDENTITY_REVIEW';
  const [{currency,kind}]=found;
  if(!currency) return 'NO_OBSERVATION';
  if(!/^[A-Z]{3}$/.test(currency)||currency!==row.currency) return 'CURRENCY_REVIEW';
  if(kind==='DIRECTORY') return 'DIRECTORY_MATCH';
  if(kind==='TAPE') return 'TRADE_MATCH';
  throw Error('SOURCE');
}

export function inspect(folder,archive){
  const load=(name,summary,field='detailsSha256')=>{
    const rows=read(join(archive,name+'-20261216.json'));
    if(digest(rows)!==read('research/admission/2026-12-16/'+summary+'.json')[field]) throw Error('INPUT_HASH');
    return rows;
  };
  const entities=load('Entities','europe-entity-review');
  const tasks=load('Tasks','entity-worklist');
  const tape=load('Listing','listing-reconciliation','rowsSha256');
  const sources=tape.map(r=>{
    const [mic,isin]=r.listing.split(':');
    return {market:r.market,mic,isin,symbol:r.symbol,currency:r.observedCurrency,kind:'TAPE',hash:r.tapeHash};
  });
  const manifest=read('research/admission/2026-12-14/nordic-main.json');
  for(const [code,mic] of [['STO','XSTO'],['CPH','XCSE']]){
    for(const segment of ['LARGE_CAP','MID_CAP','SMALL_CAP']){
      const file=code+'_'+segment;
      const raw=readFileSync(join(folder,file));
      const hash=createHash('sha256').update(raw).digest('hex');
      if(hash!==manifest.sources.find(s=>s.file===file)?.sha256) throw Error('PAGE_HASH');
      for(const row of parsePage(JSON.parse(raw),mic,segment))
        sources.push({market:mic,...row,kind:'DIRECTORY',hash});
    }
  }
  const byListing=Object.groupBy(entities,key);
  return tasks.flatMap(g=>g.listings.filter(l=>l.task==='CHECK_CURRENCY').map(l=>{
    const matches=byListing[key(l)];
    if(matches?.length!==1||matches[0].lei!==g.lei||matches[0].symbol!==l.symbol) throw Error('TASK_SCOPE');
    const [row]=matches;
    return {...l,currency:row.currency,check:checkCurrency(row,sources),
      evidence:sources.filter(s=>key(s)===key(l)).map(s=>s.hash),admitted:false};
  }));
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=inspect(process.argv[2],process.argv[3]);
  const markets={};
  for(const row of rows){
    const group=markets[row.market]??={};
    group[row.check]=(group[row.check]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?rows:{
    markets,checked:rows.length,detailsSha256:digest(rows),admitted:0,storedPairs:0
  },null,2));
}
