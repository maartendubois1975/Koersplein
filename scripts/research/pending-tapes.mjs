import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';

const segments = {XAMS:'AMS', XBRU:'BRU', XDUB:'DUB', XLIS:'LIS', XMIL:'MIL', XOSL:'OSL', XPAR:'PAR'};
const digest = /^[a-f0-9]{64}$/;

// A checked tape only avoids repeat diagnostics. It never certifies a daily bar.
export function pendingTapes(now, reports) {
  const evidence = new Map();
  const sessions = new Map();
  for (const r of reports) {
    if (r.scope!=='INTERNAL_DIAGNOSTIC' || r.storedPairs!==0 ||
        r.publicationApproved!==false || r.modelInput!==false) throw Error('INVALID_SCOPE');
    for (const m of r.markets) {
      if (!Object.hasOwn(segments,m.market) || segments[m.market]!==m.segment ||
          !digest.test(m.csvSha256) || !digest.test(m.zipSha256) ||
          !sessionCalendar(m.market,r.session).open || r.session>latestClosedSession(m.market,now) ||
          ![m.pairs,m.review,m.noEligiblePrint].every(v=>Number.isSafeInteger(v)&&v>=0) ||
          !m.listings || m.listings!==m.pairs+m.review+m.noEligiblePrint) throw Error('INVALID_TAPE');
      const key = m.market+':'+r.session;
      if ((evidence.has(key) && evidence.get(key)!==m.csvSha256) ||
          (sessions.has(m.csvSha256) && sessions.get(m.csvSha256)!==key)) throw Error('TAPE_CONFLICT');
      evidence.set(key,m.csvSha256);
      sessions.set(m.csvSha256,key);
    }
  }
  return Object.keys(segments).map(market=>{
    const latest = latestClosedSession(market,now);
    const cursor = new Date(latest+'T12:00Z');
    let previous;
    do {
      cursor.setUTCDate(cursor.getUTCDate()-1);
      previous = cursor.toISOString().slice(0,10);
    } while (!sessionCalendar(market,previous).open);
    const dates = [previous,latest];
    return {market,dates,pending:dates.filter(date=>!evidence.has(market+':'+date))};
  });
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const reports = process.argv.slice(2).map(file=>JSON.parse(readFileSync(file,'utf8')));
  console.log(JSON.stringify(pendingTapes(new Date(),reports)));
}
