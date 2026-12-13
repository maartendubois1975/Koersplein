import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';
import { inspect } from './firds-listings.mjs';
import { evidence } from './athens-predecessors.mjs';
import { classify } from './euronext-session-review.mjs';
import { checkDays } from './transfer-history.mjs';
import { releases, windows } from './first-year-windows.mjs';

const read=async file=>JSON.parse(await readFile(file));
export function timeline(rows,mic,start,end) {
  const open=[],closed=[];
  const byDate=new Map();
  for (const r of rows) {
    if (r.date<start || r.date>end || byDate.has(r.date)) throw Error('SEGMENT_DATE');
    byDate.set(r.date,r);
    if (sessionCalendar(mic,r.date).open) open.push(r);
    else {
      if (classify(r)!=='ZERO_REQUIRES_DATED_PROOF') throw Error('CLOSED_TRADE');
      closed.push(r.date);
    }
  }
  const coverage=checkDays(open,mic,start,end);
  const sessions=[...open.map(r=>({date:r.date,status:classify(r)})),
    ...coverage.missing.map(date=>({date,status:'MISSING'}))].sort((a,b)=>a.date.localeCompare(b.date));
  return {sessions,coverage,closed};
}
export async function build(dir) {
  const {results,session,post}=await read('research/admission/2026-12-13/closing-evidence.json');
  const events=await releases();
  const summer=await read('data/research/inflation-vintages-2026.json');
  for (const e of summer.events) if (!events.some(x=>x.id===e.id)) events.push(e);
  events.sort((a,b)=>Date.parse(a.available_at)-Date.parse(b.available_at));
  const output=[];
  for (const r of results) {
    const {symbol,mic,isin,currency}=r;
    const catalog=await read(candidateSessionMarkets[parentMic(mic)].catalogFile);
    const shares=catalog.shares.filter(s=>s.primaryMic===mic && s.isin===isin && s.symbol===symbol && s.currency===currency);
    if (shares.length!==1 || !/^LEI:[A-Z0-9]{20}$/.test(shares[0].issuerId)) throw Error('SEGMENT_ID');
    const sources=[];
    const raw=await evidence(dir,isin,'https://registers.esma.europa.eu/solr/esma_registers_firds/select?q=isin%3A'+isin+'&wt=json&rows=200',sources);
    const entry=inspect({symbol,mic,isin,currency,lei:shares[0].issuerId.slice(4)},JSON.parse(raw),sources[0].observedAt);
    if (entry.start>post.startdate) throw Error('SEGMENT_START');
    const withinYear=entry.start>'2025-12-11';
    const item={...entry,sources,withinYear,ipoVerified:false};
    if (withinYear) {
      item.post={...post,startdate:entry.start};
      const data=await evidence(dir,isin+'-full',r.sources[1].url,sources);
      const parse=b=>parseEuronextHistoryRows(decodeEuronextBody(b.toString()),{includePriceDefinitions:true});
      const rows=parse(data);
      const recent=await evidence(dir,isin+'-'+mic+'getHistoricalPricePopup',r.sources[1].url,sources);
      if (sources[2].sha256!==r.sources[1].sha256 ||
          JSON.stringify(rows.filter(x=>x.date>=post.startdate))!==JSON.stringify(parse(recent))) throw Error('SEGMENT_OVERLAP');
      const {sessions,coverage,closed}=timeline(rows,mic,entry.start,session);
      const review=windows({...entry,sessions},events,false);
      Object.assign(item,{coverage,closed,exceptions:sessions.filter(s=>s.status!=='POSITIVE_IN_RANGE'),
        windows:review.rows.map(({id,before,after,overlapping})=>({id,before,after,overlapping,
          bothPositive:before?.status==='POSITIVE_IN_RANGE' && after?.status==='POSITIVE_IN_RANGE'}))});
    }
    output.push(item);
  }
  return {session,retrospectiveOnly:true,modelInput:false,publicationApproved:false,importAllowed:false,
    events:events.map(({id,sourceUrl,sourceSha256,available_at})=>({id,sourceUrl,sourceSha256,available_at})),output};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
