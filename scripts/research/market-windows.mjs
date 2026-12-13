import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { sessionCalendar } from '../history/trading-calendar.mjs';
import { releases } from './first-year-windows.mjs';
import { ledger } from './session-ledger.mjs';

const read=async name=>JSON.parse(await readFile('research/admission/2026-12-13/'+name+'.json'));
const key=r=>r.mic+':'+r.isin;
export function pair(before,after,notices,through) {
  if (!(before.date<after.date && after.date<=through)) throw Error('WINDOW_DATES');
  const prior=new Set(notices.filter(n=>n.publicationDate<=through &&
    (n.executionDate===before.date || n.executionDate===after.date)).map(key));
  const pairs=new Map();
  for(const [id,left] of before.rows) {
    const right=after.rows.get(id);
    if (!right || left.symbol!==right.symbol || key(right)!==id || key(left)!==id) throw Error('WINDOW_IDENTITY');
    const states=[left.status,right.status];
    const status=states.includes('OUTSIDE')?'OUTSIDE':states.includes('PRICE_REVIEW')?'PRICE_REVIEW':
      states.includes('VOLUME_REVIEW')?'VOLUME_REVIEW':prior.has(id)?'LATER_NOTICE':
      states.includes('NO_TRADE')?'NO_TRADE':states.every(s=>s==='TRADED')?'BOTH_TRADED':null;
    if (!status) throw Error('WINDOW_STATUS');
    pairs.set(id,{symbol:left.symbol,before:left.status,after:right.status,laterNotice:prior.has(id),status});
  }
  if (before.rows.size!==after.rows.size) throw Error('WINDOW_SIZE');
  return pairs;
}

export async function build(){
  const through='2026-12-11';
  const events=(await releases()).filter(e=>e.available_at.startsWith('2026-12-') && e.available_at.slice(0,10)<through);
  const {comparisons}=await read('placement-context');
  const {records}=await read('placement-register');
  const windows=[];
  for (const market of ['XMIL','XOSL']){
    const {days,notices,catalogSha256}=await ledger(market);
    const local=new Intl.DateTimeFormat('sv-SE',{timeZone:sessionCalendar(market,through).timezone});
    const day=e=>local.format(new Date(e.available_at));
    for (const event of events){
      const before=days.findLast(s=>s.date<day(event)),after=days.find(s=>s.date>day(event));
      if (!before || !after) throw Error('INCOMPLETE_WINDOW');
      const pairs=pair(before,after,notices,through);
      const counts={};
      for(const {status} of pairs.values()) counts[status]=(counts[status]??0)+1;
      const profiles=[];
      for (const c of comparisons.filter(c=>c.market===market)){
        const placement=records.find(r=>key(r)===key(c)&&r.symbol===c.symbol);
        if (!placement || placement.catalogSha256!==catalogSha256 || placement.start>before.date) throw Error('PLACEMENT_SCOPE');
        const subject=pairs.get(key(c)),peer=pairs.get(c.reference.primaryMic+':'+c.reference.isin);
        if (subject?.symbol!==c.symbol || peer?.symbol!==c.reference.peer || subject===peer) throw Error('PROFILE_KEY');
        profiles.push({subject,peer,bothSidesTraded:subject.status==='BOTH_TRADED' && peer.status==='BOTH_TRADED'});
      }
      windows.push({market,id:event.id,available_at:event.available_at,sourceSha256:event.sourceSha256,
        before:before.date,after:after.date,counts,profiles,
        overlapping:events.filter(e=>e!==event && day(e)>=before.date && day(e)<=after.date).map(e=>e.id)});
    }
  }
  return {through,retrospectiveOnly:true,modelInput:false,publicationApproved:false,windows};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await build(),null,2));
}
