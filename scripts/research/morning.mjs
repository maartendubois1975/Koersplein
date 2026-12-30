import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs'
const venues=new Map([['ASML.AS','XAMS'],['MC.PA','XPAR'],['KBC.BR','XBRU'],['PKO.WAR','XWAR']])
const positive=n=>Number.isFinite(n)&&n>0
export function check(symbol,q,reference,now=new Date()){
 const mic=venues.get(symbol)
 if(!mic||q?.code!==symbol||!Number.isSafeInteger(q.timestamp))return 'INVALID'
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:sessionCalendar(mic,'2026-12-29').timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const [day,time]=fmt.format(now).split(' ')
 if(!sessionCalendar(mic,day).open)return 'CLOSED'
 if(time<'09:00')return 'BEFORE_OPEN'
 if(time>='12:00')return 'OUTSIDE_MORNING_TEST'
 const t=q.timestamp*1000
 if(t>now.getTime()||t<now.getTime()-30*60000)return 'TIME_REVIEW'
 const [d,h]=fmt.format(new Date(t)).split(' ')
 if(day!==d||h<'09:00')return 'STALE'
 const previous=latestClosedSession(mic,new Date(day+'T06:00:00Z'))
 const same=reference?.mic===mic&&reference?.code===symbol&&reference.date===previous&&positive(reference.close)
 return {mic,previous,day,openingPresent:positive(q.open),previousClose:!positive(q.previousClose)?'missing':!same?'unchecked':q.previousClose===reference.close?'equal':'different',archiveEligible:false}
}
