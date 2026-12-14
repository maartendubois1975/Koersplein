import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {candidateReviewContext} from '../history/archive-candidate-session-reviews.mjs';
import {parentMic} from '../history/market-definitions.mjs';
import {decodeEuronextBody,parseEuronextHistoryRows} from '../history/providers/euronext-live.mjs';
import {proof} from './placement-sessions.mjs';
import {evidence} from './athens-predecessors.mjs';
import {timeline} from './segment-year.mjs';
import {differences} from './annual-exceptions.mjs';

const parse=b=>parseEuronextHistoryRows(decodeEuronextBody(b.toString()),{includePriceDefinitions:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
export function reconcile(old,rows,mic){
  const recent=rows.filter(r=>r.date>='2026-01-01');
  const current=timeline(recent,mic,'2026-01-01','2026-12-11');
  if(!old.length||old.length!==recent.length||differences(old,recent).length||
     new Set(old.map(x=>x.date)).size!==old.length) throw Error('REVISED_OVERLAP');
  const prior=timeline(rows.filter(r=>r.date<'2026-01-01'),mic,'2025-01-01','2025-12-31');
  return {prior,current};
}
export async function build(dir,year){
  const raw=await readFile('research/admission/2026-12-13/annual-exceptions.json');
  const annual=JSON.parse(raw);
  const post={...annual.post,startdate:'2025-01-01'};
  const contexts=new Map();
  const listings=[];
  for(const item of annual.listings){
    const {symbol,isin,mic,currency}=item,market=parentMic(mic);
    if(!contexts.has(market)) contexts.set(market,await candidateReviewContext(market,post.enddate));
    const {catalog,catalogSha256}=contexts.get(market);
    const selected=catalog.shares.filter(x=>x.primaryMic===mic&&x.isin===isin);
    const url='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+isin+'-'+mic;
    if(selected.length!==1||selected[0].symbol!==symbol||selected[0].currency!==currency||
       item.sources[1].url!==url) throw Error('CATALOG_IDENTITY '+symbol);
    const sources=[];
    const old=await evidence(year,symbol,url,sources);
    const full=await evidence(dir,symbol,url,sources);
    if(sources[0].sha256!==item.sources[1].sha256) throw Error('BASELINE_HASH');
    const {prior,current}=reconcile(parse(old),parse(full),mic);
    const exceptions=[...prior.sessions,...current.sessions].filter(x=>x.status!=='POSITIVE_IN_RANGE');
    for(const x of exceptions){
      if(x.status!=='ZERO_REQUIRES_DATED_PROOF'||market!=='XMIL'||x.date<'2026-12-03') continue;
      const daily=await readFile('research/admission/daily/'+x.date+'/XMIL.json');
      const confirmed=proof(JSON.parse(daily),{symbol,isin,mic,catalogSha256,start:post.startdate},x.date,catalog.shares.length);
      if(!confirmed) throw Error('ZERO_CONFLICT');
      x.status='CONFIRMED_NO_TRADE';
      x.proof={...confirmed,reviewSha256:hash(daily)};
    }
    listings.push({symbol,isin,mic,market,currency,catalogSha256,sources,prior:prior.coverage,
      overlap:current.coverage,closed:[...prior.closed,...current.closed],exceptions,review:item.review});
  }
  return {post,annualSha256:hash(raw),modelInput:false,publicationApproved:false,retrospectiveOnly:true,listings};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
