import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {validIsin,issuerKey} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const load=async path=>JSON.parse(await readFile(path));
export function vehicle(name) {
  return /\b(?:ETF|ETN|UCITS|funds?|trust|SPAC|acquisition|investments?|warrants?|certificates?|REIT|GDR|ADR|VCT|SICAV|holdings?)\b/i.test(name);
}

export async function screen() {
  const {markets}=await load('research/admission/2026-12-14/central-europe.json');
  const plan=await load('data/europe-admission-plan.json');
  const {worklist}=await load('research/admission/2026-12-14/europe-reference.json');
  const approved=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  const all=[];
  for (const m of plan.markets) {
    const {shares}=await load(m.inventoryFile);
    for (const s of shares) all.push({...s,mic:m.mic,company:markets[m.mic]?.issuerLabels?.[s.isin]||s.company});
  }
  const byId=Object.groupBy(all,s=>s.isin);
  const names=Object.groupBy(all,s=>issuerKey(s.company||s.name||''));
  const output={};
  for (const [mic,data] of Object.entries(markets)) {
    const reference=new Set(worklist.find(m=>m.mic===mic).exact);
    const review=[],held=[];
    for (const s of all.filter(s=>s.mic===mic)) {
      const {isin}=s, name=s.company||s.name||'', flags=[];
      if (!validIsin(isin)) flags.push('ISIN');
      if (approved.has(isin)||byId[isin].length>1) flags.push('MULTIPLE_LISTINGS');
      if (!name||/^(registered|bearer) share$/i.test(name)) flags.push('ISSUER_UNKNOWN');
      else if (names[issuerKey(name)].length>1) flags.push('POSSIBLE_CLASSES');
      if (vehicle(name)) flags.push('VEHICLE_REVIEW');
      if (data.history && !data.history[isin]?.[0]) flags.push('NO_CHECKED_SESSION');
      if (mic==='XPRA' && !data.isinSegmentMatches.includes(isin)) flags.push('SEGMENT');
      if (mic==='XLON' && !reference.has(isin)) flags.push('NO_T7_CORROBORATION');
      if (flags.length) held.push([isin,flags]);
      else review.push(isin);
    }
    output[mic]={status:'PARTIAL',review,held,admitted:0,
      next:'Establish issuer activity, primary listing, rights and closed-session evidence before admission'};
  }
  return output;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await screen()));
