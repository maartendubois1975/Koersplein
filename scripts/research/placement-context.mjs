import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { candidateReviewContext } from '../history/archive-candidate-session-reviews.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { releases } from './first-year-windows.mjs';
import { sessionCalendar } from '../history/trading-calendar.mjs';

const hypotheses={
  TLM:['PRY','Stijgende materiaalprijzen drukken de brutomarge wanneer verkoopprijzen later worden aangepast.'],
  ALMS:['BZU','Hogere energiekosten drukken de operationele marge per verkochte eenheid.'],
  OMG:['MN','Een daling van advertentie-uitgaven verlaagt de omzetgroei.'],
  HEDER:['DNB','Een rentestijging verhoogt de rentemarge wanneer leningen eerder herprijzen dan deposito’s.'],
  CTUS:['WAWI','Hogere brandstofkosten verlagen de marge op reizen zonder brandstoftoeslag.'],
  VLCC:['HAFNI','Hogere financieringsrente verlaagt de kasstroom na rente per schip.'],
  OUTLT:['KID','Hogere consumentenprijzen gaan samen met minder verkochte artikelen per winkel.']
};
const read=async file=>JSON.parse(await readFile('research/admission/'+file+'.json'));
export async function build(){
  const {records}=await read('2026-12-13/placement-register');
  const {reports}=await read('2026-12-13/placement-sessions');
  const events=(await releases()).filter(e=>e.available_at.startsWith('2026-12-'));
  const comparisons=[];
  for(const market of ['XMIL','XOSL']){
    const {catalog,catalogSha256}=await candidateReviewContext(market,'2026-12-11');
    for(const r of records.filter(x=>parentMic(x.mic)===market)){
      const [peer,hypothesis]=hypotheses[r.symbol];
      const matches=catalog.shares.filter(s=>s.symbol===peer);
      if(matches.length!==1 || matches[0].isin===r.isin || catalogSha256!==r.catalogSha256) throw Error('PEER_IDENTITY');
      const {name,isin,primaryMic}=matches[0];
      const local=new Intl.DateTimeFormat('sv-SE',{timeZone:sessionCalendar(r.mic,r.start).timezone});
      const observations=[];
      for(const e of events){
        const day=local.format(new Date(e.available_at));
        if(day<r.start || day>='2026-12-11') continue;
        const cursor=new Date(day);
        do {cursor.setUTCDate(cursor.getUTCDate()+1);} while(!sessionCalendar(market,cursor.toISOString().slice(0,10)).open);
        const date=cursor.toISOString().slice(0,10);
        const d=await read('daily/'+date+'/'+market);
        if(d.session!==date || d.catalogSha256!==catalogSha256 || d.review.session!==date ||
           d.review.status!=='REVIEWED' || d.review.market!==market || d.review.identityChecks!==catalog.shares.length) throw Error('MARKET_SCOPE');
        const {counts,noTradeListings,unresolved}=d.review;
        if(counts.NO_TRADES!==noTradeListings.length || counts.SESSION_UNVERIFIED!==unresolved.length ||
           counts.TRADED+noTradeListings.length+unresolved.length!==catalog.shares.length ||
           new Set([...noTradeListings,...unresolved].map(x=>x.mic+x.isin)).size!==noTradeListings.length+unresolved.length) throw Error("MARKET_COUNTS");
        const status=(id,mic)=>{
          const same=x=>x.isin===id && x.mic===mic;
          return d.review.unresolved.some(same)?'UNRESOLVED':d.review.noTradeListings.some(same)?'NO_TRADE':'TRADED_BY_EXCLUSION';
        };
        const subject=status(r.isin,r.mic);
        const prior=reports.find(t=>t.isin===r.isin)?.windows.find(w=>w.id===e.id);
        if(prior && (prior.after.date!==date || (prior.after.status==='NO_TRADE')!==(subject==='NO_TRADE'))) throw Error('WINDOW_CONFLICT');
        observations.push({id:e.id,available_at:e.available_at,sourceSha256:e.sourceSha256,date,subject,
          peer:status(isin,primaryMic),marketCounts:d.review.counts,tapeCsvSha256:d.review.provenance.tapeCsvSha256});
      }
      comparisons.push({symbol:r.symbol,isin:r.isin,mic:r.mic,market,hypothesis,reference:{peer,name,isin,primaryMic},observations});
    }
  }
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,comparisons};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
