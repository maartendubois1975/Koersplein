import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {europeAdmissionPlan,candidateCollectionMarkets} from '../history/europe-admission.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {closedWindow} from './europe-session-window.mjs';

const source = europeAdmissionPlan.markets.find(m=>m.mic==='XMAL');
const catalog = JSON.parse(readFileSync(source.inventoryFile));
const sha = data=>createHash('sha256').update(data).digest('hex');

export function classify(rows) {
  if (!rows.length) return 'MISSING';
  if (rows.length!==1) return 'DUPLICATE';
  const [open,high,low,close,deals,volume] = rows[0];
  if (!Number.isSafeInteger(volume)||volume<0) return 'VOLUME_UNCONFIRMED';
  if (!Number.isSafeInteger(deals)||deals<0) return 'DEALS_UNCONFIRMED';
  if (!volume&&!deals) return 'ZERO_REPORTED';
  if (!volume||!deals||volume<deals) return 'CONFLICT';
  if (![open,high,low,close].every(v=>Number.isFinite(v)&&v>0&&low<=v&&v<=high)) return 'PRICE_REVIEW';
  return 'PAIR_REQUIRES_IDENTITY';
}

export function review(rows,now) {
  candidateCollectionMarkets();
  if (catalog.sourceUrl!==source.catalogSource||catalog.mic!=='XMAL') throw Error('CATALOG_SCOPE');
  const dates = closedWindow('XMAL',now);
  const days = new Map();
  for (const [date,symbol,market,...values] of rows) {
    if (date>dates[1]||!date.startsWith('2026-')||!sessionCalendar('XMAL',date).open) throw Error('SESSION_SCOPE');
    if (!days.has(date)) days.set(date,new Map());
    if (market!==510) continue;
    const book = days.get(date);
    if (!book.has(symbol)) book.set(symbol,[]);
    book.get(symbol).push(values);
  }
  const counts = {};
  const recent = {};
  const candidates = catalog.shares.filter(s=>s.mic==='XMAL'&&s.currency==='EUR'&&
    s.segment==='MSE Official List equity'&&!/preference/i.test(s.name)&&
    s.identitySource===catalog.sourceUrl&&catalog.shares.filter(t=>t.symbol===s.symbol).length===1);
  for (const date of [...new Set([...days.keys(),...dates])].sort()) {
    const daily = {};
    for (const {symbol} of candidates) {
      const state = classify(days.get(date)?.get(symbol)??[]);
      daily[state]=(daily[state]??0)+1;
      if (days.has(date)) counts[state]=(counts[state]??0)+1;
    }
    if (dates.includes(date)) recent[date]={filePresent:days.has(date),counts:daily};
  }
  return {market:'XMAL',scope:'SYMBOL_SCREEN_ONLY',daySource:source.daySource,
    catalogSource:source.catalogSource,catalogSha256:sha(readFileSync(source.inventoryFile)),
    datesObserved:days.size,candidates:candidates.length,counts,recent,
    storedPairs:0,admitted:0,modelInput:false,publicationApproved:false};
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const input = readFileSync(process.argv[2]);
  const decoder = fileURLToPath(new URL('./malta-statistics.py',import.meta.url));
  const rows = JSON.parse(execFileSync('python3',[decoder],{input,maxBuffer:16000000}));
  console.log(JSON.stringify({...review(rows,new Date()),sha256:sha(input)},null,2));
}
