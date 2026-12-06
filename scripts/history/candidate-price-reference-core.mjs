import {sessionCalendar} from './trading-calendar.mjs';
import {isTradedOhlcvBar} from '../cloudflare/europe-run-policy.mjs';
export function previousCandidateSession(market,session){
 if(!['XMIL','XOSL'].includes(market)||!sessionCalendar(market,session).open)throw Error('CANDIDATE_OPENING_SESSION');
 const d=new Date(session+'T12:00:00Z');
 for(let i=0;i<15;i++){d.setUTCDate(d.getUTCDate()-1);const day=d.toISOString().slice(0,10);if(sessionCalendar(market,day).open)return day;}
 throw Error('CANDIDATE_OPENING_PREVIOUS_SESSION');
}
// Display references only: never a transaction, candle or forecast input.
export function candidateReferencePrices(market,session,rows){
 const previousSession=previousCandidateSession(market,session);
 const current=rows.filter(r=>r.date===session),prior=rows.filter(r=>r.date===previousSession);
 if(current.length!==1||prior.length!==1)return null;
 const row=current[0],before=prior[0];
 const reference=r=>r.volume===0&&r.open===null&&r.high===null&&r.low===null&&r.close>0;
 if(!reference(row)||!(reference(before)||isTradedOhlcvBar(before))||row.close!==before.close)return null;
 return {previousSession,openingReference:before.close,closingReference:row.close};
}
