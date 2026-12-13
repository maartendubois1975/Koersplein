import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {evidence} from './athens-predecessors.mjs';
import {timeline} from './segment-year.mjs';
import {inspect} from './euronext-session-review.mjs';
import {parseEuronextQuoteHeader,decodeEuronextBody,parseEuronextHistoryRows} from '../history/providers/euronext-live.mjs';

const read=async path=>JSON.parse(await readFile('research/admission/'+path+'.json'));
const parse=b=>parseEuronextHistoryRows(decodeEuronextBody(b.toString()),{includePriceDefinitions:true});
const fields=['open','high','low','close','volume','lastTradePrice','officialVwap'];
export function differences(old,current) {
  return old.map(row=>{
    const match=current.find(x=>x.date===row.date);
    return {date:row.date,changed:match?fields.filter(k=>row[k]!==match[k]):['missing']};
  }).filter(r=>r.changed.length);
}
export async function build(dir,original) {
  const {results}=await read('2026-12-12/euronext-session-review');
  const {comparisons}=await read('2026-12-13/placement-context');
  const {markets}=await read('2026-12-13/session-ledger');
  const items=results.filter(r=>r.post.startdate==='2026-12-03');
  for(const {reference:{peer:symbol,isin,primaryMic:mic},market} of comparisons){
    if(!items.some(x=>x.isin===isin&&x.mic===mic))
      items.push({symbol,isin,mic,currency:market==='XMIL'?'EUR':'NOK'});
  }
  const post={adjusted:'N',startdate:'2026-01-01',enddate:'2026-12-11',nbSession:'100000'};
  const listings=[];
  for(const item of items){
    const {symbol,mic,isin,currency}=item;
    const sources=[],id=isin+'-'+mic;
    const url=p=>'https://live.euronext.com/en/ajax/'+p+'/'+id;
    const quote=await evidence(item.sources?original:dir,item.sources?id+'getDetailedQuote':symbol+'.q',url('getDetailedQuote'),sources);
    const raw=await evidence(dir,symbol,url('getHistoricalPricePopup'),sources);
    const rows=parse(raw);
    const {coverage,closed,sessions}=timeline(rows,mic,post.startdate,post.enddate);
    let overlap=null;
    if(item.sources){
      const old=await evidence(original,id+'getHistoricalPricePopup',url('getHistoricalPricePopup'),sources);
      if(sources[0].sha256!==item.sources[0].sha256||sources[2].sha256!==item.sources[1].sha256) throw Error('SOURCE_HASH');
      const checked=inspect(item,item.post,quote.toString(),old.toString());
      overlap={post:item.post,count:checked.size,differences:differences(parse(old),rows)};
    } else {
      const header=parseEuronextQuoteHeader(decodeEuronextBody(quote.toString()),item);
      if(!header.identityMatch||header.currency!==currency||header.valuationDate!==post.enddate||!coverage.count) throw Error("PEER_IDENTITY "+symbol);
    }
    const exceptions=sessions.filter(s=>s.status!=='POSITIVE_IN_RANGE').map(s=>{
      const row=rows.find(x=>x.date===s.date);
      return {...s,absent:fields.filter(k=>row?.[k]==null)};
    });
    const review=markets.flatMap(m=>m.sessions.flatMap(s=>s.review.filter(r=>r.mic===mic&&r.isin===isin)
      .map(r=>({date:s.date,status:r.status,laterNotice:r.laterNotice}))));
    listings.push({symbol,isin,mic,currency,sources,coverage,closed,exceptions,review,overlap});
  }
  return {post,retrospectiveOnly:true,modelInput:false,publicationApproved:false,listings};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
