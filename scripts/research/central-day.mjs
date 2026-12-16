import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {candidateCollectionMarkets,europeAdmissionPlan} from '../history/europe-admission.mjs';
import {latestClosedSession,sessionCalendar} from '../history/trading-calendar.mjs';
import {screen} from './central-screen.mjs';

const digest = bytes=>createHash('sha256').update(bytes).digest('hex');
const catalogs = await screen();
const allowed = new Set(['CHECKED','VOLUME_UNVERIFIED','TRADES_UNVERIFIED','ZERO_REPORTED','CONFLICT','PRICE_UNVERIFIED']);

export function summarize(mic,day,rows,now) {
  candidateCollectionMarkets();
  const route = europeAdmissionPlan.markets.find(m=>m.mic===mic);
  if (route?.adapter!=='central-day'||route.collectEnabled) throw Error('CENTRAL_SCOPE');
  const latest = latestClosedSession(mic,now);
  if (!sessionCalendar(mic,day).open||day>latest) throw Error('NOT_CLOSED');
  const raw = readFileSync(route.inventoryFile);
  const inventory = JSON.parse(raw);
  if (inventory.mic!==mic||(inventory.sourceUrl??inventory.source)!==route.catalogSource) throw Error('CATALOG_MISMATCH');
  const currency = mic==='XWAR'?'PLN':'CHF';
  const selected = new Set(catalogs[mic].review);
  const lookup = new Map(inventory.shares.filter(s=>selected.has(s.isin)).map(s=>[s.isin,s.currency]));
  if (!selected.size||lookup.size!==selected.size) throw Error('SCREEN_MISMATCH');
  const seen = new Map();
  let observed = 0;
  for (const [date,isin,unit,status] of rows) {
    if ((mic==='XWAR'?date!==day:date.slice(0,7)!==day.slice(0,7))||
        date>latest||!sessionCalendar(mic,date).open||!allowed.has(status)) throw Error('SOURCE_SCOPE');
    if (date!==day) continue;
    observed++;
    if (!selected.has(isin)) continue;
    const state = unit===currency&&lookup.get(isin)===currency?status:'CURRENCY_REVIEW';
    seen.set(isin,seen.has(isin)?'DUPLICATE':state);
  }
  if (!observed) throw Error('SESSION_ABSENT');
  const counts = {};
  const exceptions = [];

  for (const isin of selected) {
    const state = seen.get(isin)??'MISSING';
    if (state!=='CHECKED') exceptions.push({isin,state});
    counts[state]=(counts[state]??0)+1;
  }
  const url = route.daySource.replace('{dd-mm-yyyy}',day.split('-').reverse().join('-'))
    .replace('{year}',day.slice(0,4)).replace('{yyyymm}',day.slice(0,7).replace('-',''));
  return {mic,day,url,currency,inventorySha256:digest(raw),selectionSha256:digest([...selected].sort().join('\n')),
    observed,screened:selected.size,counts,exceptions,scope:'RESEARCH_ONLY',storedPairs:0,admitted:0,modelInput:false,publicationApproved:false};
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mic,day,file] = process.argv.slice(2);
  const raw = readFileSync(file);
  const decoder = fileURLToPath(new URL('./central-day.py',import.meta.url));
  const rows = JSON.parse(execFileSync('python3',[decoder,mic],{input:raw,maxBuffer:16000000}));
  console.log(JSON.stringify({...summarize(mic,day,rows,new Date()),sha256:digest(raw)},null,2));
}
