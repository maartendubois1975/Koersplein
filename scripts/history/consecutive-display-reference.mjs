import { createHash } from 'node:crypto';
import { sessionCalendar } from './trading-calendar.mjs';
import { reviewedSessionClose, validSessionDate } from '../../daily-session-view.mjs';
import { inspectDailyBarIntegrity } from '../cloudflare/europe-run-policy.mjs';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Display only. The current row stays SESSION_UNVERIFIED, with no OHLC candle.
// A separately dated preceding close can be used as an explicit reference;
// it cannot establish that the current session had an executed opening.
export function consecutiveDisplayReference({market,session,identity,currency,source,quote,storedClose}){
 if(!['XAMS','XBRU','XPAR','XDUB','XLIS'].includes(market)||currency!=='EUR'||
    source?.request?.adjusted!=='N'||!validSessionDate(source.request.startDate)||!validSessionDate(source.request.endDate)||!sessionCalendar(market,session).open||quote?.identityMatch!==true||!(quote.currency===currency||market==='XPAR'&&quote.currency==='')||
    !/^[a-f0-9]{64}$/.test(source?.sourceSha256??'')||!/^[a-f0-9]{64}$/.test(quote.sourceSha256??'')||
    source.sourceUrl!=='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+identity.isin+'-'+identity.mic||
    quote.sourceUrl!=='https://live.euronext.com/en/ajax/getDetailedQuote/'+identity.isin+'-'+identity.mic)return null;
 const rows=source.rows.filter(r=>r.date===session);if(rows.length!==1)return null;
 const current=rows[0];if(current.volume!==0||current.open!==null||current.high!==null||current.low!==null||!(current.close>0))return null;
 let date=new Date(session+'T12:00:00Z'),previous;
 for(let i=0;i<10;i++){date.setUTCDate(date.getUTCDate()-1);const d=date.toISOString().slice(0,10);if(sessionCalendar(market,d).open){previous=d;break;}}
 if(source.request.startDate>previous||source.request.endDate<session)return null;
 const priors=source.rows.filter(r=>r.date===previous);if(priors.length!==1)return null;
 const prior=priors[0],reference=prior.volume===0&&prior.open===null&&prior.high===null&&prior.low===null;
 if(!reference&&!inspectDailyBarIntegrity({bars:[prior]},{startDate:previous,endDate:previous}).bars.length)return null;
 if(current.close!==prior.close)return null;
 const closing=reviewedSessionClose({...identity,date:session,status:'SESSION_UNVERIFIED',sourceClose:storedClose});
 if(!closing||storedClose.kind!=='OFFICIAL_REFERENCE'||closing.close!==current.close)return null;
 const pair={date:session,previousSession:previous,...identity,currency,openingReference:prior.close,
   basis:'OFFICIAL_ADJACENT_SESSION_DISPLAY_REFERENCE',priceBasis:'UNADJUSTED',adjusted:'N',quoteIdentityVerified:true,
   sourceRequest:source.request,quoteCurrency:quote.currency||null,currencyBasis:quote.currency?'QUOTE_CURRENCY':'EXISTING_APPROVED_PARIS_EUR_DISPLAY',sourceUrl:source.sourceUrl,corroborationUrl:source.sourceUrl,
   officialSessionSourceSha256:storedClose.sourceSha256,officialSeriesSha256:source.sourceSha256,
   officialQuoteSha256:quote.sourceSha256,observedAt:source.retrievedAt,
   previousReference:prior,sessionReference:current};
 return {...pair,observationSha256:hash(pair)};
}
