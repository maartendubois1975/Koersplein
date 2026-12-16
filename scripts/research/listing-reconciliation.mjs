// Read-only cross-check. Trade classifications never fill gaps in daily history.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {pendingTapes} from './pending-tapes.mjs';
import {follow} from './europe-follow.mjs';

const read=file=>JSON.parse(readFileSync(file));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const key=r=>r.market+':'+r.mic+':'+r.isin;
const statuses={NO_REFERENCE:'noReference',MATCH_REFERENCE:'agree',CHECK_OFFICIAL_AUCTION:'differ',
  NO_ELIGIBLE_PRINT:'noEligiblePrint',REVIEW_PRINTS:'review'};

export function validateDetail(detail,report) {
  const clean={...detail,markets:detail.markets.map(({coverage,...rest})=>rest)};
  if(!isDeepStrictEqual(clean,report)) throw Error('REPORT_MISMATCH');
  for(const m of detail.markets) {
    const seen=new Set(),counts={};
    for(const {listing,status} of m.coverage) {
      if(!Object.hasOwn(statuses,status)||seen.has(listing)) throw Error('INVALID_COVERAGE');
      seen.add(listing);
      counts[status]=(counts[status]??0)+1;
    }
    if(seen.size!==m.listings||Object.entries(statuses).some(([s,k])=>(counts[s]??0)!==m[k]))
      throw Error('COUNT_MISMATCH');
    for(const e of m.exceptions)
      if(!m.coverage.some(c=>c.listing===e.listing&&c.status===e.reason)) throw Error('EXCEPTION_MISMATCH');
  }
}

export function nextStep(official,diagnostic) {
  if(official==='OUTSIDE_REGISTER') return 'CHECK_ADMISSION';
  if(diagnostic==='CHECK_OFFICIAL_AUCTION') return 'COMPARE_AUCTIONS';
  if(diagnostic==='REVIEW_PRINTS') return 'CHECK_PRINTS';
  if(official==='MISSING') return 'AWAIT_OFFICIAL_SESSION';
  if(official==='VOLUME_REVIEW'||official==='VOLUME_UNCONFIRMED') return 'VERIFY_VOLUME';
  if(official==='NOT_LISTED'||official==='NO_TRADES')
    return diagnostic==='NO_ELIGIBLE_PRINT'?'NONE':'CHECK_SESSION_CONFLICT';
  if(official==='PAIR') return diagnostic==='MATCH_REFERENCE'?'NONE':'REFERENCE_ONLY';
  throw Error('UNKNOWN_SESSION_STATE');
}

export function reconcile(reports,companies,refs) {
  const archive=Object.groupBy(companies,key);
  const reference=Object.groupBy(refs.filter(r=>r.state==='REFERENCE_MATCH'),key);
  const seen=new Set(),rows=[];
  const sessions=new Set(reports.map(r=>r.session));
  if(sessions.size!==1) throw Error('MIXED_SESSIONS');
  for(const {session,markets} of reports) for(const m of markets) {
    if(seen.has(m.market)) throw Error('DUPLICATE_MARKET');
    seen.add(m.market);
    for(const {listing,status} of m.coverage) {
      const id=m.market+':'+listing;
      const matches=archive[id]??[];
      if(matches.length!==1) throw Error('LISTING_SCOPE');
      const [c]=matches,approved=c.selection==='REGISTER';
      const currency=c.currency??null;
      if(approved===m.candidateOnly||currency!==null&&!/^[A-Z]{3}$/.test(currency??'')) throw Error('CATALOG_SCOPE');
      const candidates=reference[id]??[];
      const ref=candidates.length===1?candidates[0]:null;
      const today=approved?c.recent[session]:'OUTSIDE_REGISTER';
      if(!today) throw Error('SESSION_SCOPE');
      // compare() rejects any transaction outside the catalog currency (default EUR).
      // This only identifies the currency seen on the tape, never a listing approval.
      const observedCurrency=['NO_REFERENCE','MATCH_REFERENCE','CHECK_OFFICIAL_AUCTION'].includes(status)
        ? currency??'EUR' : null;
      rows.push({session,observedCurrency,market:m.market,listing,name:c.name,symbol:c.symbol,currency,currencySource:c.currency?'LISTING':'UNCONFIRMED',
        selection:c.selection,lei:ref?.lei??null,additionalVenues:ref?.otherRequestedVenues??null,
        diagnostic:status,official:today,nextStep:nextStep(today,status),
        tapeHash:m.csvSha256,source:c.source,first:c.first??null,last:c.last??null,
        pairs:c.pairs??null,noTrades:c.noTrades??null,volumeUnknown:c.volumeUnknown??null,
        missing:c.missing??null});
    }
  }
  return rows;
}

export function totals(rows) {
  const markets={};
  for(const [market,list] of Object.entries(Object.groupBy(rows,r=>r.market))) {
    const count=f=>list.filter(f).length;
    const dates=list.flatMap(r=>[r.first,r.last]).filter(Boolean).sort();
    markets[market]={listings:list.length,referenceMatches:count(r=>r.lei),
      currencyObserved:count(r=>r.observedCurrency),
      multipleVenues:count(r=>r.additionalVenues?.length),withHistory:count(r=>r.pairs>0),
      first:dates[0]??null,last:dates.at(-1)??null,
      archivePairs:list.some(r=>r.pairs===null)?null:list.reduce((n,r)=>n+r.pairs,0),
      missingSession:count(r=>r.official==='MISSING'),outsideRegister:count(r=>r.official==='OUTSIDE_REGISTER'),
      observedWithoutOfficial:count(r=>r.diagnostic==='NO_REFERENCE'&&['MISSING','OUTSIDE_REGISTER'].includes(r.official))};
  }
  return {markets,rowsSha256:digest(rows),storedPairs:0,publicationApproved:false,modelInput:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [stamp,firds,...args]=process.argv.slice(2);
  const now=new Date(stamp),refs=read(firds);
  if(digest(refs)!==read('research/admission/2026-12-16/firds-selection.json').sha256)
    throw Error('REFERENCE_CHANGED');
  const reports=args.filter(a=>a!=='--details').map(file=>{
    const report=read(file);
    validateDetail(report,read(file+'.summary.json'));
    return report;
  });
  const windows=pendingTapes(now,reports);
  if(windows.some(w=>w.pending.includes(w.dates.at(-1)))) throw Error('INCOMPLETE_SESSION');
  const rows=reconcile(reports,await follow(now),refs);
  console.log(JSON.stringify(args.includes('--details')?rows:totals(rows),null,2));
}
