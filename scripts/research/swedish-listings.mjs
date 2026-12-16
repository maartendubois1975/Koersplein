import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

import {validSessionDate} from '../../daily-session-view.mjs';
import {select,summarize} from './firds-selection.mjs';
import {validIsin} from './nordic-main.mjs';
import {closedWindow} from './europe-session-window.mjs';

const read=file=>JSON.parse(readFileSync(file));
const digest=data=>createHash('sha256').update(data).digest('hex');
const ngm='https://ngm-api-prod.vmate.se/instrument/list';
const prefix='https://spotlightstockmarket.com/en/companies/irtrade?InstrumentId=';
const segments={'NGM Growth Market':'NSME','NGM Main Market':'XNGM'};

export function ngmIndex(input) {
  const {url,total,pages}=input;
  if(url!==ngm||!Number.isSafeInteger(total)||total<1||pages.length!==Math.ceil(total/30))
    throw Error('DIRECTORY');
  const ids=new Set(),books=new Set(),tickers=new Set(),shares=new Map();
  pages.forEach(({query,rows,sha256,observed},i)=>{
    if(query.market!=='equities'||query.page!==i||query.size!==30||query.instrumentType!=='ALL'||
      rows.length!==Math.min(total-30*i,30)||!/^[a-f0-9]{64}$/.test(sha256)||!Number.isFinite(Date.parse(observed)))
      throw Error('PAGINATION');
    for(const r of rows) {
      if(!Number.isSafeInteger(r.insref)||books.has(r.insref)||ids.has(r.isin)) throw Error('DUPLICATE');
      books.add(r.insref);
      ids.add(r.isin);
      if(r.type!=='Shares') continue;
      if(!validIsin(r.isin)||!Object.hasOwn(segments,r.marketSegment)||!r.symbol||tickers.has(r.symbol))
        throw Error('SHARE_IDENTITY');
      tickers.add(r.symbol);
      shares.set(r.isin,{mic:segments[r.marketSegment],name:r.name,symbol:r.symbol,book:r.insref,sha256,observed});
    }
  });
  return shares;
}

export function spotlight(html,id,expected) {
  if(!/^XSAT[A-Z0-9]+$/.test(id)||!html.includes('href="'+prefix+id+'" class="menu__link is--active"'))
    throw Error('SPOTLIGHT_PAGE');
  const fields=new Map();
  for(const [,name,value] of html.matchAll(/<span class="sl-ii__label">([^<]+)<\/span>\s*<span class="sl-ii__value">([^<]*)<\/span>/g)) {
    if(fields.has(name)) throw Error('SPOTLIGHT_DUPLICATE');
    fields.set(name,value.trim());
  }
  const symbol=fields.get('Short Name'),book=fields.get('Orderbook ID');
  if(fields.get('Instrument Type')!=='Share'||!/^ES[A-Z]{4}$/.test(fields.get('CFI (ISO 10962)'))||
     !validIsin(expected)||fields.get('ISIN-Code')!==expected||!symbol||!book||
     !html.includes('('+symbol+') | Spotlight</title>')) throw Error('SPOTLIGHT_IDENTITY');
  if(!/^\d+$/.test(book)||!html.includes('<latest-trades orderbook="'+book+'"')) throw Error('SPOTLIGHT_BOOK');
  const first=fields.get('First Traded');
  return {mic:'XSAT',symbol,book,first:validSessionDate(first)?first:null,sha256:digest(html),url:prefix+id};
}

export function issuerStatus(payload,lei,now) {
  const d=payload.data,a=d?.attributes,at=payload.meta?.goldenCopy?.publishDate;
  if(!d||d.id!==lei||a?.lei!==lei||!Number.isFinite(Date.parse(at))||Date.parse(at)>now.getTime())
    throw Error('LEI_BINDING');
  return a.entity.status==='ACTIVE'&&a.entity.category==='GENERAL'&&a.registration.status==='ISSUED'
    ?'ACTIVE_GENERAL':'ENTITY_REVIEW';
}

export function datedFiles(bytes,now) {
  const dates=JSON.parse(bytes);
  if(!Array.isArray(dates)||!dates.every(d=>validSessionDate(d))||new Set(dates).size!==dates.length)
    throw Error('DATE_INDEX');
  return {url:'https://mdapi.ngm.se/delayed/post-trade',sha256:digest(bytes),
    sessions:closedWindow('XNGM',now).map(day=>({day,listed:dates.includes(day)}))};
}

export function additional(index,existing,records) {
  const seen=new Set(existing.map(r=>r.isin));
  const pending=[...index].filter(([isin])=>!seen.has(isin)).map(([isin,r])=>({
    market:'XNGM',mic:r.mic,isin,name:r.name,selection:'DIRECT_ISIN',source:ngm
  }));
  return select(records,pending,[]).map((r,i)=>({...r,isin:r.originalIsin,mic:pending[i].mic,
    needsReview:/\bPREF\b/i.test(r.name)||r.state!=='REFERENCE_MATCH'}));
}

export function review(dir,details,now,records) {
  const pinned=read('research/admission/2026-12-16/firds-selection.json');
  if(summarize(details).sha256!==pinned.sha256) throw Error('FIRDS_CHANGED');
  const input=read(join(dir,'ngm.json')),index=ngmIndex(input);
  if(input.pages.some(p=>Date.parse(p.observed)>now.getTime())) throw Error('FUTURE_DIRECTORY');
  const rows=[];
  const screened=details.filter(r=>r.selection==='ISIN_REQUIRED'&&r.state==='REFERENCE_MATCH');
  const more=additional(index,screened,records);
  for(const r of [...screened,...more]) {
    if(r.needsReview) {
      rows.push({market:r.market,isin:r.isin,issue:/\bPREF\b/i.test(r.name)?'PREFERENCE_REVIEW':r.state});
      continue;
    }
    const file=join(dir,'lei',r.lei);
    const record=existsSync(file)?readFileSync(file):null;
    const entity=record?issuerStatus(JSON.parse(record),r.lei,now):'NO_EVIDENCE';
    const item={selection:r.selection,market:r.market,isin:r.isin,lei:r.lei,entity,entityHash:record&&digest(record)};
    let local;
    if(r.market==='XNGM') local=index.get(r.isin);
    else if(r.market==='XSAT') {
      const id=/^\/en\/companies\/irabout\?InstrumentId=(XSAT[A-Z0-9]+)$/.exec(r.source)?.[1];
      if(!id) throw Error('SPOTLIGHT_SOURCE');
      const path=join(dir,id);
      if(existsSync(path)) {
        const html=readFileSync(path,'utf8');
        try { local=spotlight(html,id,r.isin); }
        catch(e) { item.issue=e.message; }
      }
    }
    if(local?.mic===r.mic) {
      item.local=local;
      if(r.market==='XSAT'&&local.first!==r.firstTradingDate) item.historyReview=true;
    }
    else item.issue??='LOCAL_IDENTITY_REVIEW';
    rows.push(item);
  }
  const counts={};
  for(const [market,list] of Object.entries(Object.groupBy(rows,r=>r.market))) {
    for(const key of ['book','symbol']) {
      const groups=Object.groupBy(list.filter(r=>r.local),r=>r.local[key]);
      for(const group of Object.values(groups)) if(group.length>1)
        for(const row of group) row.issue='LOCAL_CONFLICT';
    }
    counts[market]={candidates:list.length,matched:list.filter(r=>!r.issue).length,
      activeMatched:list.filter(r=>!r.issue&&r.entity==='ACTIVE_GENERAL').length,
      historyReview:list.filter(r=>r.historyReview).length,
      missingEntity:list.filter(r=>r.entity==='NO_EVIDENCE').length};
  }
  return {counts,ngmShares:index.size,otherInstruments:input.total-index.size,
    spotlightSessions:Object.fromEntries(['XSAT','SPDK','SPNO'].map(m=>[m,closedWindow(m,now)])),
    ngmIndex:datedFiles(readFileSync(join(dir,'dates')),now),admitted:0,storedPairs:0,modelInput:false,publicationApproved:false,rows};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const records=execFileSync('python3',[fileURLToPath(new URL('./firds-equities.py',import.meta.url)),process.argv[4]],
    {maxBuffer:80000000,encoding:'utf8'}).trim().split('\n').map(line=>JSON.parse(line));
  const result=review(process.argv[2],read(process.argv[3]),new Date(),records);
  if(!process.argv.includes('--details')) {
    result.rowsSha256=digest(JSON.stringify(result.rows));
    delete result.rows;
  }
  console.log(JSON.stringify(result,null,2));
}
