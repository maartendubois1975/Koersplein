import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {screen} from './central-screen.mjs';
import {closedWindow} from './europe-session-window.mjs';

const load=file=>JSON.parse(readFileSync(file));
const inventory=load('data/euronext-prague.json');
const evidence=load('research/admission/2026-12-14/central-europe.json');
const screening=(await screen()).XPRA;
const approvedSegments=['Prime Market','Standard Market','Start Market'];

export function segmentStatus(row) {
  const original=inventory.shares.find(s=>s.isin===row.isin);
  if (!original||row.mic!=='XPRA'||row.currency!=='CZK'||row.symbol!==original.symbol||
      row.segment!==original.segment||!approvedSegments.includes(row.segment)||
      !evidence.markets.XPRA.isinSegmentMatches.includes(row.isin)) return ['IDENTITY_REVIEW'];
  if (screening.review.includes(row.isin)) return ['PRIMARY_AND_TICKER_REQUIRED'];
  return screening.held.find(([isin])=>isin===row.isin)?.[1]??['ISSUER_REVIEW'];
}

export function segmentReport(now) {
  const segments=approvedSegments.map(segment=>{
    const url='https://www.pse.cz/en/market-data/shares/'+segment.toLowerCase().replace(' ','-');
    const source=evidence.sources.find(r=>r.url===url);
    if(!source||!/^[a-f0-9]{64}$/.test(source.sha256)) throw Error('SEGMENT_SOURCE');
    const shares=inventory.shares.filter(r=>r.segment===segment);
    const reasons=shares.map(segmentStatus);
    const ready=reasons.filter(r=>r.includes('PRIMARY_AND_TICKER_REQUIRED')).length;
    return {segment,url,sha256:source.sha256,total:shares.length,forReview:ready,held:shares.length-ready,
      reasons:reasons.flat().reduce((acc,r)=>({...acc,[r]:(acc[r]??0)+1}),{})};
  });
  if(segments.reduce((n,r)=>n+r.total,0)!==inventory.shares.length||
    new Set(inventory.shares.map(r=>r.isin)).size!==inventory.shares.length) throw Error('SEGMENT_COVERAGE');
  return {mic:'XPRA',inventorySha256:createHash('sha256').update(readFileSync('data/euronext-prague.json')).digest('hex'),
    segments,unverifiedSessions:closedWindow('XPRA',now),admitted:0,storedPairs:0,publicationApproved:false,modelInput:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(segmentReport(new Date()),null,2));
