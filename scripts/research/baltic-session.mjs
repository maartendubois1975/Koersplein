import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {parseTrading} from '../history/providers/nasdaq-baltic.mjs';
import {evidence} from './athens-predecessors.mjs';

const markets = {TLN:['XTAL','Tallinn'], RIG:['XRIS','Riga'], VLN:['XLIT','Vilnius']};
const clean = s => s.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ')
  .replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
const count = s => /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s) ? Number(s.replaceAll(',','')) : null;

export function listings(html,date) {
  const rows = [], seen = new Set();
  for (const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    if (!tr.includes('compname')) continue;
    const link = tr.match(/href="\/statistics\/en\/instrument\/([A-Z]{2}[A-Z0-9]{10})\/trading\?date=([\d-]+)"/);
    const cells = [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>clean(m[1]));
    const [mic,city] = markets[cells[13]] ?? [];
    if (!mic || !link || link[2]!==date || !cells[1] || seen.has(link[1])) throw Error('INVALID_LIST');
    seen.add(link[1]);
    rows.push({mic,city,isin:link[1],symbol:cells[1],last:cells[2],trades:count(cells[7]),volume:count(cells[8])});
  }
  if (!rows.length) throw Error('EMPTY_LIST');
  return rows;
}

function matches(html,row,date) {
  const m = clean(html).match(/\((\d{2}\.\d{2}\.\d{4})\) (\w+) market \| (?:Regulated market|First North(?: Foreign)?) shares (\S+) \| ISIN ([A-Z0-9]+)\b/);
  return Boolean(m && m[1]===date.split('-').reverse().join('.') && m[2]===row.city &&
    m[3]===row.symbol && m[4]===row.isin);
}

export function session(html,row,date) {
  if (!matches(html,row,date)) return 'IDENTITY_OR_DATE_MISSING';
  const m = clean(html).match(/\bTrades (\S+) Volume (\S+) Turnover /);
  if (!m || row.trades===null || count(m[1])!==row.trades) return 'TRADES_UNVERIFIED';
  if (row.volume===null || count(m[2])!==row.volume) return 'VOLUME_UNVERIFIED';
  if (!row.trades && !row.volume) return 'ZERO_TRADES_REPORTED';
  if (!row.trades || !row.volume) return 'VOLUME_UNVERIFIED';
  const bar = parseTrading(html,date,row.isin);
  return bar && bar.volume===row.volume && bar.close===Number(row.last)
    ? 'LAST_AND_RANGE_CHECKED' : 'PRICE_UNVERIFIED';
}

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
