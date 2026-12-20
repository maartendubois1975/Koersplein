// Read-only replay. No quote values or source payloads in the queue.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {checkEurope} from './europe-pair-check.mjs';
import {activityReview} from './prague-activities.mjs';
import {digest} from './verify-session-history.mjs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {validSessionDate,listingIdentity} from '../../daily-session-view.mjs';

export function followUp(status){
  switch(status){
    case 'VERIFIED': case 'NO_TRADES': case 'NOT_LISTED':
    case 'MATCH_PENDING_ADMISSION': return null;
    case 'MISSING': case 'MISSING_FILE': case 'MISSING_ROW': case 'MISSING_PRICE':
      return 'VERIFY_OFFICIAL_SESSION_SOURCE';
    case 'ABSENT_BAR': return 'CHECK_APPEND_ONLY_ELIGIBILITY';
    case 'ZERO_VOLUME_REVIEW': return 'VERIFY_TRADE_COUNT_AND_LAST_DATE';
    case 'UNCONFIRMED_VOLUME': case 'VOLUME_CONFLICT': return 'VERIFY_VOLUME';
    case 'TRADE_DATE_OR_COUNT_REVIEW': return 'VERIFY_SESSION_DATE_AND_COUNT';
    case 'ARCHIVE_IDENTITY': case 'ARCHIVE_CURRENCY': case 'CURRENCY_CONFLICT':
      return 'VERIFY_LISTING_AND_UNIT';
    case 'CONFLICT': case 'PRICE_CONFLICT': case 'DUPLICATE_BAR': case 'UNEXPECTED_BAR':
      return 'QUARANTINE_FOR_REPLAY';
    default: throw Error('UNKNOWN_SESSION_STATUS');
  }
}

export async function repairQueue(archive,prague,window){
  if(digest(archive.details)!==archive.summary.detailsSha256||
    digest(prague.details)!==prague.summary.detailsSha256) throw Error('REPAIR_DIGEST');
  const seen=new Set(),details=[],counts={};
  function inspect(market,listing,date,status,source){
    const key=listing+'/'+date;
    if(!validSessionDate(date)||!/^[A-Z0-9]{4}:[A-Z0-9]{12}$/.test(listing)||
       seen.has(key)) throw Error('REPAIR_SCOPE');
    seen.add(key);
    const action=followUp(status);
    const totals=counts[market]??={};
    totals[status]=(totals[status]??0)+1;
    if(action) details.push({market,listing,date,status,source,action});
  }
  const allowed=new Map();
  for(const {market,listing,date,status} of archive.details){
    const key=market+'/'+date;
    if(!allowed.has(key)){
      if(!archive.summary.markets[market]?.operationalRegister||
        !archive.summary.markets[market].sessions.some(s=>s.session===date)) throw Error('REPAIR_MARKET');
      const catalog=await loadCompanyCatalog(market);
      allowed.set(key,new Set(catalog.shares.map(s=>listingIdentity(s,market,date).storageKey)));
    }
    if(!allowed.get(key).has(listing)) throw Error('REPAIR_LISTING');
    inspect(market,listing,date,status,'data/daily-sessions/'+market+'/'+date+'.json');
  }
  for(const row of prague.details){
    for(const {session,comparison} of row.sessions){
      const matches=window.sources.filter(s=>s.session===session);
      const url='https://ftp.pse.cz/results.ak/pl'+session.replaceAll('-','').slice(2)+'.zip';
      if(matches.length!==1||matches[0].source!==url) throw Error('REPAIR_SOURCE');
      inspect('XPRA','XPRA:'+row.isin,session,comparison,url);
    }
  }
  return {details,summary:{scope:'OFFLINE_REVIEW',counts,inspected:seen.size,
    pending:details.length,detailsSha256:digest(details),archiveWrite:false,newPairs:0}};
}

export async function replayRepairs(now){
  const window=JSON.parse(readFileSync('research/admission/2026-12-19/prague-window.json'));
  return repairQueue(await checkEurope(now),activityReview(),window);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await replayRepairs(new Date());
  console.log(JSON.stringify(process.argv.includes('--details')?result.details:result.summary,null,2));
}
