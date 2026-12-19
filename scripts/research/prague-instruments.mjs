import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';
import {segmentStatus} from './prague-segments.mjs';

const read=file=>JSON.parse(readFileSync(file));
const catalog=read('data/euronext-prague.json');
const root='research/admission/2026-12-19/';

export function bindInstruments(batch,window){
  const seen=new Set(),tickers=new Set(),hashes=new Set();
  const size=catalog.shares.length;
  if(batch.observed!=='2026-12-19'||window.mic!=='XPRA'||batch.records.length!==size||
    window.listings.length!==size||window.sources.map(s=>s.session).join()!=='2026-12-17,2026-12-18')
    throw Error('XPRA_BATCH_SCOPE');
  const rows=catalog.shares.map(share=>{
    const item=batch.records.find(x=>x.isin===share.isin);
    const line=window.listings.find(x=>x.isin===share.isin);
    if(!item||!line||share.mic!=='XPRA'||seen.has(item.isin)||tickers.has(item.xetra)||
      hashes.has(item.sha256)||item.source!=='https://www.pse.cz/en/detail/'+share.isin||
      !/^[a-f0-9]{64}$/.test(item.sha256)||item.security!=='Shares'||item.currency!==share.currency||
      item.segment!==share.segment||line.segment!==share.segment||!/^[A-Z0-9.-]{1,12}$/.test(item.xetra)||
      line.sessions.length!==2||line.sessions.some(s=>!['MATCH_PENDING_ADMISSION','ZERO_VOLUME_REVIEW'].includes(s)))
      throw Error('XPRA_BINDING');
    seen.add(item.isin);
    tickers.add(item.xetra);
    hashes.add(item.sha256);
    const checks=segmentStatus(share);
    return {mic:'XPRA',isin:item.isin,display:share.symbol,xetra:item.xetra,currency:item.currency,
      segment:item.segment,sessions:line.sessions,activity:'UNVERIFIED',
      review:checks.includes('PRIMARY_AND_TICKER_REQUIRED')?['PRIMARY_REQUIRED']:checks,
      admitted:false,storedPairs:0};
  });
  return {rows,summary:{observed:batch.observed,sourceDigest:digest(batch),windowDigest:digest(window),
    rowsDigest:digest(rows),verifiedInstruments:rows.length,differentLabels:rows.filter(r=>r.display!==r.xetra).length,
    primaryReview:rows.filter(r=>r.review.includes('PRIMARY_REQUIRED')).length,
    admitted:0,storedPairs:0,publicationApproved:false,modelInput:false}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=bindInstruments(read(root+'prague-instruments.json'),read(root+'prague-window.json'));
  console.log(JSON.stringify(process.argv.includes('--details')?result.rows:result.summary,null,2));
}
