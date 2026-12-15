import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export function merge(years) {
  const data=new Map(), totals=[];
  for(const {year,days,checked} of years) {
    const sessions=new Set(days);
    if(sessions.size!==days.length || !days.length || days.some(d=>!d.startsWith(year+'-')||
       new Date(d).toISOString().slice(0,10)!==d) || totals.some(t=>t.year===year)) throw Error('SESSION_CONFLICT');
    let count=0;
    for(const [isin,dates] of Object.entries(checked)) {
      if(!dates.length || new Set(dates).size!==dates.length || dates.some(d=>!sessions.has(d))) throw Error('INVALID_SERIES');
      const ordered=dates.toSorted();
      if(!data.has(isin)) data.set(isin,{isin,annual:{}});
      data.get(isin).annual[year]={first:ordered[0],last:ordered.at(-1),count:dates.length};
      count+=dates.length;
    }
    totals.push({year,sessions:days.length,isinCount:Object.keys(checked).length,count});
  }
  const series=[...data.values()].sort((a,b)=>a.isin.localeCompare(b.isin));
  return {totals,series,allYears:series.filter(s=>Object.keys(s.annual).length===years.length).length,
    scope:'CHECKED observations only. First and last are bounds, not continuous coverage, listing dates or confirmed trading gaps.',
    admitted:0,archived:0,publication:false};
}

export async function build() {
  const load=async f=>JSON.parse(await readFile('research/admission/'+f));
  const years=[];
  for(const year of [2022,2023,2024,2025]) {
    const r=await load('2026-12-15/xnco-'+year+'.json');
    if(r.year!==year||r.mic!=='XNCO') throw Error('WRONG_MARKET_YEAR');
    const days=r.sessions.map(([d])=>d);
    const checked=Object.fromEntries(Object.entries(r.byStatusAndIsin.CHECKED)
      .map(([isin,idx])=>[isin,idx.map(i=>days[i])]));
    years.push({year,days,checked});
  }
  const {XNCO}=await load('2026-12-14/newconnect-start.json');
  return merge([...years,{year:2026,days:Object.keys(XNCO.reports),checked:XNCO.checked}]);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build()));
