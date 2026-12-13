import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { buildCandidateListingHistory } from '../history/candidate-listing-history.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';
import { build as daily } from './placement-sessions.mjs';

const hash=raw=>createHash('sha256').update(raw).digest('hex');
const same=(a,b)=>a.isin===b.isin && a.mic===b.mic && a.symbol===b.symbol;
export function merge(report,segment,sources) {
  const open=new Set(report.unconfirmed);
  const confirmed=new Map(report.confirmed.map(c=>[c.date,[c.reviewSha256]]));
  const zeros=new Set(segment.exceptions.map(e=>e.date));
  if (!same(report,segment) || confirmed.size!==report.confirmed.length || open.size!==report.unconfirmed.length ||
      [...open].some(d=>confirmed.has(d)) || open.size+confirmed.size!==zeros.size ||
      [...zeros].some(d=>!open.has(d)&&!confirmed.has(d)) || report.positive+zeros.size!==segment.coverage.count)
    throw Error('HISTORY_PARTITION');
  for (const source of sources) {
    if (!same(report,source) || !/^[a-f0-9]{64}$/.test(source.quoteSha256) ||
        !/^[a-f0-9]{64}$/.test(source.sourceSha256)) throw Error('HISTORY_IDENTITY');
    for (const date of source.noTradeDates) {
      if (!validSessionDate(date) || !zeros.has(date) || !sessionCalendar(report.mic,date).open ||
          source.missingSessions.includes(date) || source.unresolvedDates?.includes(date)) throw Error('HISTORY_CONFLICT');
      const refs=confirmed.get(date)??[];
      if (refs.includes(source.sourceSha256)) throw Error('HISTORY_DUPLICATE');
      confirmed.set(date,[...refs,source.sourceSha256]);
      open.delete(date);
    }
  }
  return {symbol:report.symbol,isin:report.isin,mic:report.mic,positive:report.positive,
    confirmed:Object.fromEntries([...confirmed].sort(([a],[b])=>a.localeCompare(b))),unconfirmed:[...open].sort(),
    historicalEvidence:sources.map(({sourceSha256,quoteSha256,noTradeDates,reviewHash=null})=>({sourceSha256,quoteSha256,noTradeDates,reviewHash}))};
}
export async function build() {
  const {reports,session}=await daily();
  const {output}=JSON.parse(await readFile('research/admission/2026-12-13/segment-year.json'));
  const {records}=JSON.parse(await readFile('research/admission/2026-12-13/placement-register.json'));
  const {results}=await buildCandidateListingHistory();
  const rows=[];
  for (const r of reports) {
    const listing=records.find(x=>same(x,r));
    const sources=results.filter(x=>same(x,r));
    if (r.symbol==='TLM') {
      const reviews=[];
      for (const day of ['02','03']) {
        const raw=await readFile('research/admission/2026-12-'+day+'/candidate-history-bridge.json');
        const review=JSON.parse(raw);
        const m=review.results.find(x=>x.market==='XMIL');
        const entries=m.rows.filter(x=>same(x,r));
        if (review.publicationApproved!==false || m.catalogSha256!==listing.catalogSha256 || entries.length!==1)
          throw Error('BRIDGE_SCOPE');
        const [entry]=entries;
        if (entry.status!=='REVIEW_INCOMPLETE' || entry.noTradeDates.some(d=>d>review.end || d<=entry.retainedLastDate ||
            !(Date.parse(entry.quoteObservedAt)>=Date.parse(d) && Date.parse(entry.quoteObservedAt)<Date.parse(d)+8*86400000)))
          throw Error('BRIDGE_DATE');
        reviews.push({...entry,sourceSha256:entry.officialSourceSha256,reviewHash:hash(raw)});
      }
      for (const review of reviews) for (const date of review.noTradeDates) {
        if (!r.confirmed.some(c=>c.date===date) && !reviews.every(x=>x.noTradeDates.includes(date))) throw Error('BRIDGE_DISAGREEMENT');
      }
      sources.push(...reviews);
    }
    rows.push(merge(r,output.find(x=>same(x,r)),sources));
  }
  return {session,retrospectiveOnly:true,publicationApproved:false,modelInput:false,rows};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
