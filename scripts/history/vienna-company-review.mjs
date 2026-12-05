const clean=value=>String(value??'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&#039;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const isinPattern=/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;
export const viennaDirectoryUrl='https://www.wienerborse.at/en/listing/shares/companies-list/';
export function parseViennaDirectory(html){
 const table=[...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map(m=>m[1]).find(t=>/Type of Security/.test(t)&&/Market Segment/.test(t)&&/ISIN/.test(t));
 if(!table)throw Error('VIENNA_DIRECTORY_HEADER_MISSING');
 const rows=[];
 for(const row of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const raw=[...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>m[1]);
  if(!raw.length)continue;if(raw.length!==6)throw Error('VIENNA_DIRECTORY_ROW_WIDTH');
  const [isin,name,country,market,segment,type]=raw.map(clean);
  if(!isinPattern.test(isin)||!name)throw Error('VIENNA_DIRECTORY_IDENTITY');
  const href=raw[1].match(/<a\b[^>]*href="([^"]+)"/i)?.[1];
  const url=href?new URL(href.replaceAll('&amp;','&'),'https://www.wienerborse.at').href:null;
  if(!url?.startsWith('https://www.wienerborse.at/'))throw Error('VIENNA_DIRECTORY_ISSUER_SOURCE');
  rows.push({isin,name,country,market,segment,type,url});
 }
 if(!rows.length||new Set(rows.map(r=>r.isin)).size!==rows.length)throw Error('VIENNA_DIRECTORY_DUPLICATE_OR_EMPTY');
 return rows;
}
export function selectViennaCandidates(rows){
 const selected=[],excluded=[],groups=new Map();
 for(const row of rows){
  if(row.market!=='Regulated Market'){excluded.push({...row,reason:'OTHER_MARKET_REVIEW_SEPARATE'});continue;}
  if(row.type!=='Equity Share'){excluded.push({...row,reason:'EXCLUDE_FUND_PREFERRED_OR_DEPOSITORY_LINE'});continue;}
  if(!groups.has(row.name))groups.set(row.name,[]);groups.get(row.name).push(row);
 }
 for(const group of groups.values()){
  if(group.length===1){selected.push(group[0]);continue;}
  const prime=group.filter(r=>r.segment==='prime market');
  if(prime.length===1){selected.push(prime[0]);excluded.push(...group.filter(r=>r!==prime[0]).map(r=>({...r,reason:'ADDITIONAL_ISSUER_LINE_REVIEW_REQUIRED'})));}
  else excluded.push(...group.map(r=>({...r,reason:'MULTIPLE_ISSUER_LINES_UNRESOLVED'})));
 }
 return {selected:selected.sort((a,b)=>a.isin.localeCompare(b.isin)),excluded};
}
export function parseViennaListingHeader(html,isin,{allowGerman=false}={}){
 const summary=html.match(/<span\b[^>]*class="header-summary"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
 const text=clean(summary),match=text.match(/ISIN:\s*([A-Z0-9]{12})\s*·\s*(?:Symbol|Kürzel):\s*([A-Z0-9._-]+)/);
 const canonical=html.match(/<meta\b[^>]*property="og:url"[^>]*content="([^"]+)"/i)?.[1];
 if(!match||match[1]!==isin||!(canonical?.startsWith('https://www.wienerborse.at/en/')||allowGerman&&canonical?.startsWith('https://www.wienerborse.at/aktien-'))||!canonical.includes(isin))throw Error('VIENNA_HEADER_IDENTITY_MISMATCH');
 return {isin,symbol:match[2],listingSourceUrl:canonical};
}
