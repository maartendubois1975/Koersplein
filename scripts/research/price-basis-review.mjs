import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {evidence} from './athens-predecessors.mjs';
import {timeline} from './segment-year.mjs';
import {decodeEuronextBody,parseEuronextHistoryRows} from '../history/providers/euronext-live.mjs';

const parse=b=>parseEuronextHistoryRows(decodeEuronextBody(b.toString()),{includePriceDefinitions:true});
const read=async n=>JSON.parse(await readFile('research/admission/2026-12-14/'+n+'.json'));
const base='https://www.kongsberg.com/news/news-archive/';
const notices=[
  ['dividend','2026/key-information-relating-to-the-cash-dividend-to-be-paid-by-kongsberg/',
   '2/6/2026 6:17:21 AM','14 April 2026',['Dividend amount: 2.20 per share','Dividend amount: 3.50 per share','Declared currency: NOK']],
  ['plan','2025/key-information-regarding-the-demerger-of-kongsberg-gruppen-asa/',
   '12/17/2025 7:21:00 PM','23 April 2026',['1:1, each share in KOG entitles the holder to one share in KM ASA']]
];
export function compare(raw,adjusted,mic,post){
  for(const rows of [raw,adjusted]){
    const {coverage}=timeline(rows,mic,post.startdate,post.enddate);
    if(coverage.missing.length) throw Error('BASIS_GAP');
  }
  const byDate=new Map(adjusted.map(r=>[r.date,r]));
  if(raw.length!==byDate.size) throw Error('BASIS_LENGTH');
  const intervals=[];
  let changed=0;
  for(const r of [...raw].sort((a,b)=>a.date.localeCompare(b.date))){
    const other=byDate.get(r.date);
    if(!other||![r.close,other.close].every(v=>Number.isFinite(v)&&v>0)) throw Error('BASIS_CLOSE');
    if(JSON.stringify(r)!==JSON.stringify(other)) changed++;
    const ratio=Number((r.close/other.close).toFixed(4));
    if(intervals.at(-1)?.ratio!==ratio) intervals.push({from:r.date,ratio,rows:0});
    const group=intervals.at(-1);
    group.through=r.date;
    group.rows++;
  }
  return {changed,intervals};
}
export async function build(dir,original){
  const {post,listings}=await read('two-year-review');
  const split=await read('kongsberg-split');
  const announcements=[],reviews=[];
  for(const [name,path,stamp,date,checks] of notices){
    const sources=[];
    const html=(await evidence(dir,name,base+path,sources)).toString().replace(/\s+/g,' ');
    const body=html.replace(/<[^>]*>/g,'').replace(/\s+/g,' ');
    if(!html.includes('itemprop="datePublished" content="'+stamp+'"')||
       !['Ex-date: '+date,...checks].every(x=>body.includes(x))) throw Error('NOTICE_CHANGED');
    announcements.push({name,source:sources[0],publishedAsShown:stamp,timezone:null,
      announcedExDate:name==='plan'?'2026-04-23':'2026-04-14',terms:name==='plan'?{entitlement:'1:1 KM ASA'}:{nok:[2.20,3.50]}});
  }
  for(const symbol of ['KOG','IDNTT']){
    const r=listings.find(x=>x.symbol===symbol);
    const sources=[],id=r.isin+'-'+r.mic,url=r.sources[1].url;
    const raw=await evidence(original,symbol,url,sources);
    const adjusted=await evidence(dir,id,url,sources);
    if(post.adjusted!=='N'||sources[0].sha256!==r.sources[1].sha256||!url.endsWith('/'+id)) throw Error('BASIS_SOURCE');
    const result=compare(parse(raw),parse(adjusted),r.mic,post);
    if(symbol==='KOG'){
      const dates=[split.newRegistrationStart,...announcements.map(x=>x.announcedExDate)];
      const a=result.intervals;
      if(r.isin!==split.newIsin||a.length!==4||dates.some((d,i)=>a[i+1].from!==d)||
         Math.abs(a[0].ratio/a[1].ratio-split.ratio.new)>0.001||a.at(-1).ratio!==1) throw Error('ACTION_BOUNDARY');
    }
    reviews.push({symbol,isin:r.isin,mic:r.mic,sources,...result});
  }
  return {post,comparisonPost:{...post,adjusted:'Y'},retrospectiveOnly:true,modelInput:false,
    publicationApproved:false,mergeAllowed:false,announcements,reviews};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
