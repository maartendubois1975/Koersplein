import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { loadCandidateListingBoundaries } from '../history/candidate-listing-history.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader } from '../history/providers/euronext-live.mjs';
import { evidence } from './athens-predecessors.mjs';
import { classify } from './euronext-session-review.mjs';

export function checkDays(rows,mic,start,end) {
  const dates = new Set();
  for (const r of rows) {
    if (r.date < start || r.date > end || !sessionCalendar(mic,r.date).open || dates.has(r.date)) throw Error('TRANSFER_CALENDAR');
    dates.add(r.date);
  }
  const missing = [];
  for (let d=new Date(start); d<=new Date(end); d.setUTCDate(d.getUTCDate()+1)) {
    const day=d.toISOString().slice(0,10);
    if (sessionCalendar(mic,day).open && !dates.has(day)) missing.push(day);
  }
  return { count:rows.length, positiveInRange:rows.filter(r=>classify(r)==='POSITIVE_IN_RANGE').length, missing };
}

export async function build(dir) {
  const {rows}=JSON.parse(await readFile('research/admission/2026-12-12/firds-listings.json'));
  const {events}=await loadCandidateListingBoundaries();
  const results=[];
  for (const e of events.filter(r=>r.predecessor)) {
    const t=rows.find(r=>r.symbol===e.symbol && r.isin===e.isin && r.mic===e.mic && r.start===e.startDate);
    if (!t) throw Error('TRANSFER_TARGET');
    const {isin,mic}=e.predecessor;
    const key=isin+'-'+mic;
    const prefix='https://live.euronext.com/en/ajax/';
    const sources=[];
    const post={adjusted:'N',startdate:'2026-09-01',enddate:new Date(Date.parse(t.start)-86400000).toISOString().slice(0,10),nbSession:'100000'};
    const html=await evidence(dir,t.symbol,prefix+'getHistoricalPricePopup/'+key,sources);
    const data=parseEuronextHistoryRows(decodeEuronextBody(html.toString()),{includePriceDefinitions:true});
    const coverage=checkDays(data,mic,post.startdate,post.enddate);
    let status;
    if (e.type==='SEGMENT_TRANSFER') {
      const prior=t.priorVenues.find(v=>v.mic===mic);
      if (isin!==t.isin || !prior || data.some(d=>d.date>prior.end)) throw Error('TRANSFER_SCOPE');
      const quote=decodeEuronextBody((await evidence(dir,key,prefix+'getDetailedQuote/'+key,sources)).toString());
      const matches=venue=>parseEuronextQuoteHeader(quote,{isin,mic:venue,currency:t.currency}).identityMatch;
      status=matches(mic)?'OLD_QUOTE_REVIEW':matches(t.mic)?'CURRENT_VENUE_RETURNED':'UNVERIFIED_QUOTE';
    } else {
      const url='https://registers.esma.europa.eu/solr/esma_registers_firds/select?q=isin%3A'+isin+'&wt=json&rows=200';
      const {response:r,responseHeader:h}=JSON.parse(await evidence(dir,isin,url,sources));
      if (h.status!==0 || h.params.q!=='isin:'+isin || !r.numFoundExact || r.start || r.docs.length!==r.numFound ||
          r.docs.some(d=>d.isin!==isin)) throw Error('TRANSFER_FIRDS');
      status=r.docs.some(d=>d.mic===mic && d.lei===t.lei)?'OLD_MIC_REVIEW':'NO_EXACT_MIC';
    }
    results.push({symbol:t.symbol,isin:t.isin,mic:t.mic,start:t.start,predecessor:e.predecessor,post,
      sources,status,coverage,importAllowed:false,ipoEligible:false});
  }
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,results};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
