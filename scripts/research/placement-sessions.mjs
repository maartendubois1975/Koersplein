import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { candidateReviewContext } from '../history/archive-candidate-session-reviews.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';

const read=async file=>JSON.parse(await readFile('research/admission/'+file+'.json'));
const validHash=s=>/^[a-f0-9]{64}$/.test(s);
const zero='ZERO_REQUIRES_DATED_PROOF';
export function proof(daily,entry,date,size) {
  const r=daily.review;
  if (daily.market!=='XMIL' || daily.session!==date || daily.catalogSha256!==entry.catalogSha256 ||
      r.market!==daily.market || r.session!==date || r.status!=='REVIEWED' || r.publicationApproved!==false ||
      r.identityChecks!==size || r.counts.NO_TRADES!==r.noTradeListings.length ||
      r.counts.TRADED+r.counts.NO_TRADES+r.counts.SESSION_UNVERIFIED!==size ||
      !['tapeZipSha256','tapeCsvSha256','officialSha256'].every(k=>validHash(r.provenance[k]))) throw Error('DAY_SCOPE');
  const same=x=>x.isin===entry.isin && x.mic===entry.mic;
  const matches=r.noTradeListings.filter(same);
  if ([...r.unresolved,...r.tradeConflicts,...r.otherSessionNotices,...r.cancelledTradeIds].some(same) ||
      matches.length>1) throw Error('DAY_CONFLICT');
  if (!matches.length) return null;
  const [{lastTradeDate,quoteSha256,symbol}]=matches;
  if (!validHash(quoteSha256) || symbol!==entry.symbol || !validSessionDate(lastTradeDate) ||
      lastTradeDate>=date || lastTradeDate<entry.start || !sessionCalendar(entry.mic,lastTradeDate).open) throw Error('DAY_QUOTE');
  return {date,lastTradeDate,quoteSha256,tapeCsvSha256:r.provenance.tapeCsvSha256};
}

export async function build() {
  const {records}=await read('2026-12-13/placement-register');
  const {output,session}=await read('2026-12-13/segment-year');
  const {catalog,catalogSha256}=await candidateReviewContext('XMIL',session);
  const reports=[];
  const days=[];
  for (const name of ['02','03','04','07','08','09','10','11']) {
    const date='2026-12-'+name;
    const raw=await readFile('research/admission/daily/'+date+'/XMIL.json');
    days.push({date,daily:JSON.parse(raw),sha256:createHash('sha256').update(raw).digest('hex')});
  }
  for (const entry of records.filter(r=>r.mic==='EXGM')) {
    const {symbol,mic,isin}=entry;
    const item=output.find(t=>t.isin===isin && t.symbol===symbol && t.mic===mic && t.start===entry.start);
    if (!item || item.coverage.missing.length || catalogSha256!==entry.catalogSha256 ||
        item.exceptions.some(e=>e.status!==zero)) throw Error('YEAR_SCOPE');
    const zeros=new Set(item.exceptions.map(e=>e.date));
    const confirmed=[];
    for (const {date,daily,sha256} of days) {
      const record=proof(daily,entry,date,catalog.shares.length);
      if (!record) continue;
      if (!zeros.has(date) || zeros.has(record.lastTradeDate)) throw Error('YEAR_CONFLICT');
      for (const d=new Date(record.lastTradeDate);d.toISOString().slice(0,10)<session;){
        d.setUTCDate(d.getUTCDate()+1);
        const day=d.toISOString().slice(0,10);
        if (day>=date) break;
        if (sessionCalendar(mic,day).open && !zeros.has(day)) throw Error('INTERVENING_TRADE');
      }
      if (days.some(d=>d.date>date && d.daily.review.otherSessionNotices.some(n=>n.isin===isin && n.executionDate===date))) {
        throw Error('LATER_NOTICE');
      }
      confirmed.push({...record,reviewSha256:sha256});
    }
    const supported=new Set(confirmed.map(c=>c.date));
    const side=s=>s && supported.has(s.date)?{date:s.date,status:'NO_TRADE'}:s;
    const windows=item.windows.map(({id,before,after,overlapping,bothPositive})=>({
      id,before:side(before),after:side(after),overlapping,bothPositive
    }));
    reports.push({symbol,isin,mic,positive:item.coverage.positiveInRange,confirmed,
      unconfirmed:[...zeros].filter(date=>!supported.has(date)),windows});
  }
  return {session,retrospectiveOnly:true,publicationApproved:false,modelInput:false,reports};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
