import {remainingSessions} from './december-window.mjs';
import {readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {dailyState, validSessionDate} from '../../daily-session-view.mjs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {europeAdmissionPlan} from '../history/europe-admission.mjs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';

export function closedWindow(mic,now) {
  const last = latestClosedSession(mic,now);
  const cursor = new Date(last+'T12:00Z');
  for (let i=0;i<15;i++) {
    cursor.setUTCDate(cursor.getUTCDate()-1);
    const day = cursor.toISOString().slice(0,10);
    if (sessionCalendar(mic,day).open) return [day,last];
  }
  throw Error('NO_APPROVED_CLOSED_SESSION '+mic);
}

export function inspectDay(catalog,date,snapshot) {
  if (snapshot.market!==catalog.mic || snapshot.session!==date || !Array.isArray(snapshot.results))
    throw Error('ARCHIVE_SCOPE');
  const keys = snapshot.results.map(row=>row.mic+':'+row.isin);
  if (new Set(keys).size!==keys.length) throw Error('DUPLICATE_LISTING');
  const counts = {date,pairs:0,noTrades:0,notListed:0,missing:0,volumeUnconfirmed:0};
  for (const share of catalog.shares) {
    const row = dailyState(snapshot,share,catalog.mic);
    if (row?.status==='NO_TRADES') counts.noTrades++;
    else if (row?.status==='NOT_LISTED') counts.notListed++;
    else {
      if (row?.status==='TRADED') counts.pairs++;
      else counts.missing++;
      if (row?.bar && !(Number.isFinite(row.bar.volume)&&row.bar.volume>0)) counts.volumeUnconfirmed++;
    }
  }
  return counts;
}

// Only count the five approved daily archives. Candidate diagnostics are separate.
export async function europeWindow(now) {
  const contracts = JSON.parse(readFileSync('data/company-register-contracts.json')).markets;
  const markets = [...Object.keys(contracts),...europeAdmissionPlan.markets.map(m=>m.mic)];
  return Promise.all(markets.map(async mic=>{
    let dates;
    try { dates = closedWindow(mic,now); }
    catch (error) {
      if (!/^MARKET_CALENDAR_(YEAR_)?NOT_APPROVED /.test(error.message)) throw error;
      const partial=remainingSessions(mic,now);
      if(partial) return {mic,dates:partial.sessions.map(s=>s.day),partial,blocked:error.message};
      return {mic,blocked:error.message};
    }
    if (!Object.hasOwn(contracts,mic)) return {mic,dates,blocked:'NO_OPERATIONAL_REGISTER'};
    const catalog = await loadCompanyCatalog(mic);
    const dir = 'data/daily-sessions/'+mic;
    const files = readdirSync(dir).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f))
      .map(f=>f.slice(0,10)).filter(d=>validSessionDate(d)&&d<=dates[1]).sort();
    const cache = new Map();
    function day(date) {
      if (!cache.has(date)) cache.set(date,inspectDay(catalog,date,JSON.parse(readFileSync(dir+'/'+date+'.json'))));
      return cache.get(date);
    }
    const hasPair = date=>day(date).pairs>0;
    return {mic,dates,first:files.find(hasPair)??null,last:files.findLast(hasPair)??null,
      days:dates.map(date=>files.includes(date)?day(date):{date,missingFile:true})};
  }));
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await europeWindow(new Date())));
