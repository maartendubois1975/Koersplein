import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {regionalList} from '../research/southeast.mjs';
import {sessionCalendar,latestClosedSession} from './trading-calendar.mjs';
import {europeAdmissionPlan} from './europe-admission.mjs';

const files={XZAG:'southeast',XLJU:'europe-round'};
const json=async file=>JSON.parse(await readFile(file));

export function checkDay(raw,mic,date,shares,now=new Date()) {
  if (!Object.hasOwn(files,mic)||!sessionCalendar(mic,date).open||
      date>latestClosedSession(mic,now)) throw Error('SESSION_NOT_CLOSED');
  if (!shares.length || new Set(shares.map(s=>s.isin)).size!==shares.length ||
      shares.some(s=>s.mic!==mic||!s.symbol||s.currency!=='EUR')) throw Error('INVALID_REGISTER');
  const rows=regionalList(raw,date,mic,{strict:true});
  const decisions={},counts={};
  for (const s of shares) {
    const row=rows.get(s.isin);
    const status=!row?'MISSING':row.symbol!==s.symbol?'SYMBOL_REVIEW':
      row.currency!==s.currency?'CURRENCY_REVIEW':row.status;
    decisions[s.isin]=status;
    counts[status]=(counts[status]||0)+1;
  }
  return {counts,decisions};
}

export async function review(dir,dates) {
  if (!dates.length||new Set(dates).size!==dates.length) throw Error('SESSION_SCOPE');
  const report={scope:'RESEARCH_ONLY',admitted:0,storedPairs:0,confirmedNoTrade:0,
    modelInput:false,publicationApproved:false,markets:{}};
  for (const [mic,file] of Object.entries(files)) {
    const plan=europeAdmissionPlan.markets.find(m=>m.mic===mic);
    const ids=(await json('research/admission/2026-12-14/'+file+'.json')).markets[mic].review;
    const shares=(await json(plan.inventoryFile)).shares.filter(s=>ids.includes(s.isin));
    if (shares.length!==ids.length) throw Error('REGISTER_DRIFT');
    const sessions=report.markets[mic]={};
    for (const date of dates) {
      const calendar=sessionCalendar(mic,date);
      const row=sessions[date]={source:plan.daySource.replace('{date}',date),calendar:calendar.sourceUrl};
      if (!calendar.open) { row.status='MARKET_CLOSED'; continue; }
      try {
        const bytes=await readFile(join(dir,mic+'-'+date+'.csv'));
        row.sha256=createHash('sha256').update(bytes).digest('hex');
        Object.assign(row,checkDay(bytes.toString(),mic,date,shares));
      } catch(e) {
        row.blocked=/^[A-Z_]+$/.test(e.message)?e.message:'SOURCE_REVIEW';
      }
    }
  }
  return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await review(process.argv[2],process.argv.slice(3))));
