import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {reference} from './europe-reference.mjs';
import {validIsin} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const parents={WBDP:'XWBO',WBDM:'XWBO',FRAS:'XFRA',FRAA:'XFRA',FRAB:'XFRA',
  MUNB:'XMUN',DUSA:'XDUS',DUSB:'XDUS',HANA:'XHAN',STUB:'XSTU',ZBUL:'XBUL'};

export function reconcile(index,known) {
  const list=Object.entries(parents).map(([segment,parent])=>({segment,parent,review:[],repairs:[]}));
  const symbols=new Map();
  for(const entries of index.values()) for(const {symbol} of entries)
    symbols.set(symbol,1+(symbols.get(symbol)??0));
  for(const [isin,entries] of index) for(const {primary,symbol,currency} of entries) {
    const market=list.find(m=>m.segment===primary);
    if(!market) continue;
    const flags=[];
    if(!validIsin(isin)) flags.push('ISIN');
    if(entries.length!==1 || !symbol || symbols.get(symbol)!==1) flags.push('AMBIGUOUS');
    if(known.has(isin)) flags.push('REGISTER_OVERLAP');
    if(currency!=='EUR') flags.push('XETRA_CURRENCY');
    const item={isin,xetraSymbol:symbol,flags};
    market[flags.length?'repairs':'review'].push(item);
  }
  return list;
}

export async function build(file) {
  const raw=await readFile(file);
  const index=reference(raw.toString('latin1'),'2026-12-15');
  const known=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  const json=async f=>JSON.parse(await readFile(f));
  for(const market of (await json('data/europe-admission-plan.json')).markets)
    for(const s of (await json(market.inventoryFile)).shares) known.add(s.isin);
  const {source}=await json('research/admission/2026-12-14/europe-reference.json');
  return {source,date:'2026-12-15',sha256:createHash('sha256').update(raw).digest('hex'),
    worklist:reconcile(index,known),admitted:0,archived:0,publication:false,
    scope:'Xetra active common shares only. Primary MIC indications. Local listings and prices unconfirmed.',
    next:'Confirm operating issuer, local identity, currency, calendar, EOD source and storage, commercial and transfer rights.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
