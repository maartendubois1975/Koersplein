import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {markets,clean,matches,listings,session} from '../history/providers/baltic-session.mjs';
export {listings,session};
import {evidence} from './athens-predecessors.mjs';

// Issuer pages are current observations, never point-in-time eligibility evidence.
export function activity(html,row,date) {
  if (!matches(html,row,date)) return 'UNVERIFIED';
  const business = clean(html.match(/Core business:\s*([\s\S]{1,400}?)(?:<br\b|<\/p>)/i)?.[1] ?? '');
  if (/holding|investments?|fund\b/i.test(business)) return 'EXCLUDED';
  return /production|manufactur|wholesale|retail|construction|property development|real estate development|transportation|port services|water supply|software development|telecommunications|dairy products|biotechnology|distillers|thermal energy|SaaS/i.test(business)
    ? 'OPERATING_INDICATION' : 'REVIEW';
}

export async function inspect(dir,date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0,10)!==date) throw Error('DATE');
  const sources=[], results=[], inventory=[];
  for (const [mic,city] of Object.values(markets)) {
    const file = 'data/euronext-'+city.toLowerCase()+'.json';
    const {shares} = JSON.parse(await readFile(file));
    inventory.push(...shares.filter(s=>s.mic===mic));
  }
  const base='https://nasdaqbaltic.com/statistics/en/';
  async function capture(name,path) {
    try {
      return (await evidence(dir,name,base+path+'?date='+date,sources)).toString();
    } catch (error) {
      if (error.code==='ENOENT') return '';
      throw error;
    }
  }
  for (const row of listings(await capture('shares','shares'),date)) {
    const {mic,isin,symbol}=row;
    const path='instrument/'+isin+'/';
    const trading=session(await capture(isin,path+'trading'),row,date);
    const issuer=activity(await capture('c'+isin,path+'company'),row,date);
    const matched=inventory.filter(s=>s.isin===isin && s.symbol===symbol && s.mic===mic && s.currency==='EUR').length===1;
    results.push({mic,isin,symbol,matched,trading,issuer,
      candidate:matched && issuer==='OPERATING_INDICATION' && trading==='LAST_AND_RANGE_CHECKED'});
  }
  return {date,provider:'nasdaq-baltic-official',researchOnly:true,publication:false,
    rights:'Commercial use, redistribution and transfer unverified',results,sources};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await inspect(process.argv[2],process.argv[3]),null,2));
