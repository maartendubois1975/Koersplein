// Count only rows already reconciled against immutable day files and history.
// An empty day, a missing file and confirmed zero trades are different outcomes.
import {validSessionDate} from '../../daily-session-view.mjs';

export function historyCoverage(markets,rows){
  const byMarket=Map.groupBy(rows,r=>r.market);
  if([...byMarket.keys()].some(m=>!markets.includes(m)))throw Error('UNKNOWN_MARKET');
  return markets.map(market=>{
    const lines=new Set(),missingDays=[],partialDays=[],unresolvedDays=[],noTradeDays=[];
    const days=Map.groupBy(byMarket.get(market)??[],r=>r.date);
    if(days.has(null)&&days.size!==1)throw Error('MIXED_CALENDAR');
    let first=null,last=null,pairs=0,unresolved=0,noTrades=0;
    for(const date of [...days.keys()].sort()){
      const day=days.get(date);
      if(date===null&&day.every(r=>r.status==='CALENDAR_BLOCKED'))continue;
      if(!validSessionDate(date))throw Error('INVALID_SESSION');
      const seen=new Set();
      let verified=0,open=0,quiet=0;
      for(const r of day){
        if(r.status==='VERIFIED'){
          if(!r.mic||!r.isin||!r.symbol||!r.unit)throw Error('INCOMPLETE_PAIR');
          const key=JSON.stringify([r.mic,r.isin,r.symbol,r.unit,r.segment??null,r.book??null]);
          if(seen.has(key))throw Error('DUPLICATE_PAIR');
          seen.add(key);
          lines.add(key);
          verified++;
        }else if(r.status==='NO_TRADES')quiet++;
        else if(r.status!=='NOT_LISTED')open++;
      }
      if(verified){
        first??=date;
        last=date;
        if(open)partialDays.push(date);
      }else if(open){
        if(day.every(r=>['MISSING_FILE','NO_LOCAL_SHEET','NOT_LISTED'].includes(r.status)))missingDays.push(date);
        else unresolvedDays.push(date);
      }else if(quiet)noTradeDays.push(date);
      pairs+=verified;
      noTrades+=quiet;
      unresolved+=open;
    }
    return {market,first,last,pairs,lines:lines.size,noTrades,unresolved,missingDays,
      partialDays,unresolvedDays,noTradeDays,calendarBlocked:days.has(null)};
  });
}
