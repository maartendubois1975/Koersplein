import {tradingCalendars} from '../history/market-definitions.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

// Official remaining exceptions observed 16 Dec. Never extend to earlier months
// or use these partial schedules for automated collection.
const evidence={
  XLON:'c270c618c8f87a3491dced959e8692fc511591228444bd5d87ad7c052ccd0fe3',
  XLUX:'b2d1f046cf66a09bfce3c0410265f389759d41375ec3992097a55ec22f7f2b12'
};
export function remainingSessions(mic,now) {
  if(!Object.hasOwn(evidence,mic)) return null;
  const config=tradingCalendars.calendars[tradingCalendars.markets[mic]];
  // Both markets remain on standard time throughout this bounded interval.
  const local=new Date(now.getTime()+(mic==='XLUX'?3600000:0)).toISOString();
  const today=local.slice(0,10);
  if(today<'2026-12-14'||today>'2027-01-06') return null;
  const sessions=[];
  const cursor=new Date(today+'T12:00Z');
  while(sessions.length<2) {
    const day=cursor.toISOString().slice(0,10);
    if(day<'2026-12-14') return null;
    const {open,halfDay}=day>='2027-01-01'?sessionCalendar(mic,day):{
      open:![0,6].includes(cursor.getUTCDay())&&day!=='2026-12-25'&&
        !(mic==='XLON'&&day==='2026-12-28'),
      halfDay:['2026-12-24','2026-12-31'].includes(day)
    };
    if(open&&(day!==today||local.slice(11,16)>=config.finalizedAfter))
      sessions.unshift({day,halfDay});
    cursor.setUTCDate(cursor.getUTCDate()-1);
  }
  return {sessions,sourceUrl:config.sourceUrl,decemberSha256:evidence[mic],researchOnly:true};
}
