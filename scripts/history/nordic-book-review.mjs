import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parsePage,validIsin} from '../research/nordic-main.mjs';
import {screen} from '../research/first-north.mjs';
import {latestClosedSession,sessionCalendar} from './trading-calendar.mjs';

const routes={XSTO:['STO','SEK'],XCSE:['CPH','DKK'],XHEL:['HEL','EUR'],XICE:['ICE','ISK']};
const json=async file=>JSON.parse(await readFile(file));
const digest=raw=>createHash('sha256').update(raw).digest('hex');

export function matchBooks(rows,known) {
  const books=Object.groupBy(rows,r=>r.orderbookId);
  const identities=Object.groupBy(rows,r=>r.isin);
  const symbols=Object.groupBy(rows,r=>r.mic+'|'+r.symbol);
  return rows.map(r=>{
    const {isin,symbol,orderbookId:book,mic,segment}=r;
    const market=r.target||mic;
    const status=!validIsin(isin)||!/^TX\d+$/.test(book)||r.currency!==routes[mic][1]?'IDENTITY_REVIEW':
      books[book].length!==1||symbols[mic+'|'+symbol].length!==1?'BOOK_CONFLICT':
      identities[isin].length!==1?'MULTIPLE_LISTINGS':
      !known.has([market,isin,symbol].join('|'))?'COMPANY_REVIEW':
      r.target&&r.micCode!==market?'SEGMENT_REVIEW':'BOUND';
    return {market,isin,symbol,book,segment,status};
  });
}

// Only a source-dated observation can be assigned to a session.
// The screener's last sale is never an official close.
export function checkSession(mic,date,records,now=new Date()) {
  if (!Object.hasOwn(routes,mic)||!sessionCalendar(mic,date).open||
      date>latestClosedSession(mic,now)) throw Error('SESSION_NOT_CLOSED');
  const counts={};
  for(const r of records) {
    if (r.mic!==mic) throw Error('MARKET_MISMATCH');
    let state='UNDATED';
    if (r.lastTradedDate) {
      if (r.binding!=='BOUND') state='NOT_BOUND';
      else if (r.lastTradedDate!==date) state='OTHER_DATE';
      else if (r.observedAt.slice(0,10)<date) state='FUTURE_TRADE';
      else if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(r.volume)||
          !Number.isSafeInteger(Number(r.volume.replaceAll(',','')))) state='VOLUME_UNCONFIRMED';
      else if (Number(r.volume.replaceAll(',',''))===0) state='ZERO_REPORTED';
      else state=Number.isFinite(Number(r.lastSalePrice))&&Number(r.lastSalePrice)>0?'LAST_ONLY':'PRICE_MISSING';
    }
    counts[state]=(counts[state]||0)+1;
  }
  return counts;
}

export async function review(dir,dates) {
  if (!dates.length||new Set(dates).size!==dates.length) throw Error('DATE_SCOPE');
  const base='research/admission/2026-12-14/';
  const main=await json(base+'nordic-main.json'), growth=await json(base+'first-north.json');
  const rows=[],known=new Set(),sources=[];
  for (const [mic,[code]] of Object.entries(routes)) {
    for (const [isin,symbol] of main.worklist.find(m=>m.mic===mic).leads)
      known.add([mic,isin,symbol].join('|'));
    const north=growth.worklist.find(m=>m.mic===mic);
    for (const r of north.observations) if (north.reviewQueue.includes(r.isin))
      known.add([north.target,r.isin,r.symbol].join('|'));
    for(const segment of ['LARGE_CAP','MID_CAP','SMALL_CAP','FIRST_NORTH']) {
      const first=segment==='FIRST_NORTH';
      const file=first?code:code+'_'+segment;
      const source=first?growth.sources.find(s=>s.code===code):main.sources.find(s=>s.file===file);
      const raw=await readFile(join(dir,file));
      if (digest(raw)!==source.sha256) throw Error('SOURCE_CHANGED '+file);
      const page=JSON.parse(raw);
      if(first) screen(page,code);
      else parsePage(page,mic,segment);
      const observedAt=new Date(page.status.timestamp).toISOString();
      sources.push({file,url:source.url,sha256:source.sha256,observedAt});
      for(const r of page.data.instrumentListing.rows)
        rows.push({...r,mic,segment,target:first?north.target:null,observedAt});
    }
  }
  const bindings=matchBooks(rows,known);
  const markets={};
  for(const mic of Object.keys(routes)) {
    const subset=rows.map((r,i)=>({...r,binding:bindings[i].status})).filter(r=>r.mic===mic);
    const listings=bindings.filter((_,i)=>rows[i].mic===mic);
    const sessions=Object.fromEntries(dates.map(date=>[date,checkSession(mic,date,subset)]));
    markets[mic]={sessions,listings,bound:listings.filter(r=>r.status==='BOUND').length};
  }
  return {scope:'PINNED_SCREEN_REPLAY',sources,markets,admitted:0,storedPairs:0,
    confirmedNoTrade:0,publicationApproved:false,modelInput:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await review(process.argv[2],process.argv.slice(3))));
