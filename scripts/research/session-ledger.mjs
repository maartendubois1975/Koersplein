import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { reviewTreviExit } from './milan-exit.mjs';
import { candidateRecentCoverage } from '../history/candidate-recent-coverage.mjs';
import { candidateReviewContext,publicCandidateReview } from '../history/archive-candidate-session-reviews.mjs';
import { candidateRetirements } from '../history/candidate-listing-history.mjs';

const key=r=>r.mic+':'+r.isin;
const same=(a,b)=>key(a)===key(b) && a.symbol===b.symbol;
const hash=b=>createHash('sha256').update(b).digest('hex');

export function link(days) {
  const seen=new Set(), notices=[];
  for (const day of days) for (const n of day.notices) {
    const prior=days.find(d=>d.date===n.executionDate);
    const id=[key(n),n.executionDate,n.tradeId].join('/');
    if (!prior || !n.tradeId || n.modification!=='-' || seen.has(id) || n.publicationDate!==day.date ||
        n.executionDate>=day.date) throw Error('NOTICE_SCOPE');
    seen.add(id);
    const from=prior.rows.get(key(n)),to=day.rows.get(key(n));
    if (!from || !to || from.symbol!==to.symbol || [from,to].some(r=>r.status==='OUTSIDE')) throw Error('NOTICE_IDENTITY');
    notices.push({...n,symbol:from.symbol,executionStatus:from.status,publicationStatus:to.status,
      executionCsv:prior.csv,publicationCsv:day.csv});
  }
  return notices;
}

export async function ledger(market) {
  const context=await candidateReviewContext(market,'2026-12-11');
  const {catalog,catalogSha256}=context;
  const coverage=await candidateRecentCoverage({...context,size:7,now:new Date('2026-12-12T12:00:00Z')});
  const exits=await candidateRetirements(catalog);
  const days=[], inputs=new Map();
  for (const summary of coverage.days) {
    const {date}=summary;
    const raw=await readFile('research/admission/daily/'+date+'/'+market+'.json');
    const d=JSON.parse(raw);
    const review=publicCandidateReview({...d.review,catalogSha256:d.catalogSha256},catalog,date,catalogSha256);
    if (!review.noTradeListings || review.identityChecks!==catalog.shares.length ||
        summary.source!=='REVIEWED_FORWARD_ARCHIVE') throw Error('LEDGER_SCOPE');
    inputs.set(date,{review,sha256:hash(raw)});
    const rows=new Map();
    for (const {primaryMic:mic,isin,symbol} of catalog.shares) {
      const item={mic,isin,symbol};
      const match=r=>same(r,item);
      const dated=r=>match(r)&&r.date===date;
      const outside=exits.some(r=>match(r)&&date>=r.effectiveDate);
      const noTrade=review.noTradeListings.some(match);
      const price=coverage.repairs.some(dated),volume=coverage.volumeReviews.some(dated);
      const unresolved=review.unresolved.some(match);
      if (rows.has(key(item)) || (price && volume) || (volume && !unresolved) ||
          (!outside && unresolved && !price && !volume)) throw Error('LEDGER_CONFLICT');
      const status=outside?'OUTSIDE':price?'PRICE_REVIEW':volume?'VOLUME_REVIEW':noTrade?'NO_TRADE':'TRADED';
      rows.set(key(item),{...item,status});
    }
    const count=s=>[...rows.values()].filter(r=>r.status===s).length;
    if (count('OUTSIDE')!==summary.notListed || count('TRADED')!==summary.traded ||
        count('PRICE_REVIEW')!==summary.applicable-summary.completePairs ||
        count('VOLUME_REVIEW')!==summary.confirmedPricePairs || count('NO_TRADE')!==summary.referencePairs)
      throw Error('LEDGER_COUNTS '+date);
    days.push({date,rows,notices:review.otherSessionNotices,csv:review.provenance.tapeCsvSha256,
      reviewHash:hash(raw),summary});
  }
  const exit=market==='XMIL' ? reviewTreviExit(catalog,coverage.days,inputs,coverage.repairs,coverage.volumeReviews) : null;
  for (const exclusion of exit?.excluded??[]) {
    const day=days.find(d=>d.date===exclusion.date);
    const target=day.rows.get(key(exit));
    if (target?.symbol!==exit.symbol || target.status!==(exclusion.archivedReference?'NO_TRADE':'PRICE_REVIEW'))
      throw Error('EXIT_STATUS');
    day.original={applicable:day.summary.applicable,completePairs:day.summary.completePairs,noTrade:day.summary.referencePairs};
    target.status='OUTSIDE';
    const s=day.summary, reference=Number(exclusion.archivedReference);
    day.summary={...s,applicable:s.applicable-1,completePairs:s.completePairs-reference,
      referencePairs:s.referencePairs-reference,notListed:s.notListed+1,complete:s.completePairs-reference===s.applicable-1};
  }
  return {market,catalogSha256,days,exit,notices:link(days)};
}

export async function build(){
  const markets=[];
  for(const market of ['XMIL','XOSL']){
    const {catalogSha256,days,notices,exit}=await ledger(market);
    const sessions=days.map(({date,summary,reviewHash,csv,rows,original})=>{
      const affected=new Set(notices.filter(n=>n.executionDate===date).map(key));
      const review=[...rows.values()].filter(r=>r.status.endsWith('_REVIEW') || affected.has(key(r)))
        .map(r=>({...r,laterNotice:affected.has(key(r))}));
      return {date,reviewHash,csv,...(original && {original}),applicable:summary.applicable,completePairs:summary.completePairs,
        noTrade:summary.referencePairs,review};
    });
    markets.push({market,catalogSha256,sessions,notices,...(exit && {exit})});
  }
  return {through:'2026-12-11',retrospectiveOnly:true,modelInput:false,publicationApproved:false,markets};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await build(),null,2));
}
