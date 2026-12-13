import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const read = async name=>JSON.parse(await readFile('research/admission/'+name+'.json'));
export function verdict(results, key, date) {
  const matches = results.filter(r=>r.symbol===key.symbol && r.mic===key.mic && r.isin===key.isin);
  if (matches.length!==1) throw Error('SECONDARY_IDENTITY');
  const [r] = matches;
  if (r.exchange==='ath') return 'SAME_VENDOR_ONLY';
  if (r.venueUnresolved) return 'UNRESOLVED_VENUE';
  if (new Set(r.dates).size!==r.checked || !r.dates.includes(date) ||
      r.exceptions.length+r.exact!==r.checked || new Set(r.exceptions.map(e=>e.date)).size!==r.exceptions.length ||
      r.exceptions.some(e=>!r.dates.includes(e.date))) throw Error('SECONDARY_COVERAGE');
  const issue = r.exceptions.find(e=>e.date===date);
  if (!issue) return 'MATCH_ONLY';
  if (issue.official==='INCOMPLETE_POSITIVE') return 'INCOMPLETE_OFFICIAL';
  return issue.volume==='SAME_POSITIVE' ? 'PRICE_REVIEW' : issue.volume ?? 'MISSING';
}

export async function build() {
  const {results} = await read('2026-12-13/secondary-reconciliation');
  const {groups} = await read('2026-12-12/volume-recovery');
  const {listings} = await read('2026-12-13/inflation-context');
  const tapes = groups.map(({file,date,csvSha256,targets})=>({file,date,csvSha256,
    targets:targets.map(t=>({...t,secondary:verdict(results,t,date),originalRequired:true}))}));
  const windows = listings.flatMap(l=>l.rows.map(({id,before,after,overlapping,bothObserved})=>{
    const side = s=>s && {date:s.date,archive:s.status,secondary:verdict(results,l,s.date)};
    const left = side(before), right = side(after);
    return {symbol:l.symbol,mic:l.mic,isin:l.isin,id,left,right,
      bothMatched:bothObserved && left?.secondary==='MATCH_ONLY' && right?.secondary==='MATCH_ONLY',
      overlapping};
  }));
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,tapes,windows};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(),null,2));
}
