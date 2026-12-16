// Links from NGM are research leads, never identity or activity approvals.
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {profile} from './spotlight-activity.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const read=path=>JSON.parse(readFileSync(path));
const key=name=>name.replaceAll('&amp;','&').normalize('NFC').trim().replace(/\s+/g,' ').toUpperCase();

export function directory(html) {
  const cards=[...html.matchAll(/<article class="post--company">([\s\S]*?)<\/article>/g)];
  if(!cards.length||cards.length!==html.split('<article class="post--company">').length-1)
    throw Error('INCOMPLETE_DIRECTORY');
  return cards.map(([,card])=>{
    const match=card.match(/<h2 class="h5">\s*<a href="([^"]+)">([^<]+)<\/a>\s*<\/h2>/);
    if(!match||!/^https?:\/\//i.test(match[1])) return null;
    const url=new URL(match[1]);
    if(url.username||url.password||!key(match[2])) return null;
    return {name:key(match[2]),site:url.origin};
  }).filter(Boolean);
}

export function inspect(row,links,folder) {
  const {market,isin,lei,local}=row;
  const base={market,isin,lei,symbol:local.symbol};
  if(market==='XNGM'){
    const matches=links.filter(link=>link.name===key(local.name));
    return matches.length===1?{...base,state:'SITE_LEAD',site:matches[0].site}
      :{...base,state:'NAME_REVIEW'};
  }
  const id=local.url.split('=')[1];
  if(!/^XSAT[A-Z0-9]+$/.test(id)) throw Error('INSTRUMENT');
  const file=join(folder,'about',id);
  if(!existsSync(file)) return {...base,state:'PENDING'};
  const html=readFileSync(file,'utf8');
  if(!html) return {...base,state:'UNAVAILABLE'};
  try {
    const {descriptionHash,url}=profile(row,html);
    return {...base,state:'PROFILE_MATCH',descriptionHash,url};
  } catch(e) {
    if(!['PROFILE_IDENTITY','DESCRIPTION_REVIEW'].includes(e.message)) throw e;
    return {...base,state:e.message};
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [input,folder]=process.argv.slice(2);
  const {rows}=read(input);
  if(hash(JSON.stringify(rows))!==read('research/admission/2026-12-16/swedish-listings.json').rowsSha256)
    throw Error('SELECTION_CHANGED');
  const pages=Array.from({length:7},(_,i)=>readFileSync(join(folder,'ngm'+(i+1)),'utf8'));
  pages.forEach((html,i)=>{
    const next=html.match(/href="https:\/\/www.ngm.se\/en\/our-companies-eng\?page=(\d+)" class="next"/)?.[1];
    if(i<6?Number(next)!==i+2:next||!html.includes('<span class="next">Next page</span>')) throw Error('PAGE_ORDER');
  });
  const hashes=pages.map(hash);
  if(new Set(hashes).size!==pages.length) throw Error('DUPLICATE_PAGE');
  const links=pages.flatMap(directory);
  const selected=rows.filter(r=>r.local&&!r.issue&&r.entity==='ACTIVE_GENERAL');
  const details=selected.map(r=>inspect(r,links,folder));
  const counts={};
  for(const {market,state} of details){
    const group=counts[market]??={};
    group[state]=(group[state]??0)+1;
  }
  console.log(JSON.stringify(process.argv.includes('--details')?details:{
    counts,hashes,detailsSha256:hash(JSON.stringify(details)),admitted:0,storedPairs:0
  },null,2));
}
