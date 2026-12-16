// Summaries are public-safe. Review descriptions only on the private console.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const digest=s=>createHash('sha256').update(s).digest('hex');
const read=file=>JSON.parse(readFileSync(file));

export function profile(row,html) {
  if(row.market!=='XSAT'||row.local?.mic!=='XSAT'||row.issue||row.entity!=='ACTIVE_GENERAL')
    throw Error('NOT_SELECTED');
  const url=row.local.url.replace('/irtrade?','/irabout?');
  const links=[...html.matchAll(/href="([^"]+)" class="menu__link is--active"/g)];
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  if(!/^https:\/\/spotlightstockmarket\.com\/en\/companies\/irabout\?InstrumentId=XSAT[A-Z0-9]+$/.test(url)||
     links.length!==1||links[0][1]!==url||!title?.endsWith(' ('+row.local.symbol+') | Spotlight'))
    throw Error('PROFILE_IDENTITY');
  const bodies=[...html.matchAll(/<div class="ir-intro__body">([\s\S]*?)<\/div>/g)];
  const text=bodies[0]?.[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  if(bodies.length!==1||!text||text.length<50) throw Error('DESCRIPTION_REVIEW');
  return {isin:row.isin,lei:row.lei,url,title,descriptionHash:digest(text),text};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [input,folder,limit]=process.argv.slice(2);
  const {rows}=read(input);
  if(digest(JSON.stringify(rows))!==read('research/admission/2026-12-16/swedish-listings.json').rowsSha256)
    throw Error('SELECTION_CHANGED');
  const selected=rows.filter(r=>!r.issue&&r.entity==='ACTIVE_GENERAL'&&r.local&&r.market==='XSAT');
  if(!Number.isInteger(+limit)||+limit<1||+limit>selected.length) throw Error('LIMIT');
  const profiles=selected.slice(0,+limit).map(row=>{
    const id=row.local.url.split('=')[1];
    return profile(row,readFileSync(join(folder,id),'utf8'));
  });
  const evidence=profiles.map(({text,...metadata})=>metadata);
  console.log(JSON.stringify(process.argv.includes('--details')?profiles:{
    checked:evidence.length,remaining:selected.length-evidence.length,
    evidenceSha256:digest(JSON.stringify(evidence)),admitted:0
  },null,2));
}
