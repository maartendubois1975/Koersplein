import {createHash} from 'node:crypto';
import {parseAthensDay} from '../../research/admission/athens/day-file.mjs';
import {sessionCalendar,latestClosedSession} from '../history/trading-calendar.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {athens} from './mediterranean-wide.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const base='https://athens.euronext.com/en/';
// Normalized, separately hashed trading lines. This does not authenticate
// the provider, establish completeness or enable storage.
export function growthReplay(date,{bytes,record,inventory},now){
  if(date<'2026-12-21'||!sessionCalendar('XATH',date).open||date>latestClosedSession('XATH',now))
    throw Error('GROWTH_DATE');
  const source=base+'market-data/statistics/eod-closing-prices/alternative/stocks/0/'+date.replaceAll('-','')+'/txt';
  if(record?.market!=='ENAX'||record.session!==date||record.source!==source||
     !Buffer.isBuffer(bytes)||bytes.length>8000000||hash(bytes)!==record.sha256||
     !Buffer.isBuffer(inventory)||inventory.length>4000000||hash(inventory)!==record.inventory)
    throw Error('GROWTH_EVIDENCE');
  const ref=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(inventory));
  if(ref.date!==date||ref.source!==base+'trade/trading-products/trading-issuers'||
     !Array.isArray(ref.lines)||!ref.lines.length)throw Error('GROWTH_REFERENCE');
  const {byIsin}=parseAthensDay(bytes,{mic:'ENAX',date});
  const seen=new Set(),symbols=new Set(),counts={};
  let bound=0;
  for(const r of ref.lines){
    if(r.mic!=='ENAX'||r.segment!=='Growth'||!isValidIsin(r.isin)||seen.has(r.isin)||
       typeof r.symbol!=='string'||!r.symbol.trim()||symbols.has(r.symbol))throw Error('GROWTH_LINE');
    seen.add(r.isin);
    symbols.add(r.symbol);
    const row=byIsin.get(r.isin);
    const status=r.currency!=='EUR'||r.unit!=='EUR'?'UNIT_REVIEW':athens(row,r.symbol);
    if(row&&status!=='IDENTITY_REVIEW'&&status!=='UNIT_REVIEW')bound++;
    counts[status]=(counts[status]??0)+1;
  }
  return {mic:'ENAX',date,status:'UNARCHIVED',counts,unbound:byIsin.size-bound,
    sha256:record.sha256,inventory:record.inventory,archiveWrite:false,collectionAuthorized:false};
}
