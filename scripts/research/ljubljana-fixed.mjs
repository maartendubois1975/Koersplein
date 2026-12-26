// Offline intake only. LJSE BTStecajEUR format, one-based fixed columns.
// No source access, trade approval, no-trade inference or archive writes.
import {createHash} from 'node:crypto';
import {validSessionDate} from '../../daily-session-view.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {lineStatus} from './adriatic-replay.mjs';

const column=(line,start,width)=>line.slice(start-1,start-1+width).trim();
const local=date=>date.split('-').reverse().join('.');
function number(value,integer=false){
  if(!value)return null;
  if(!(integer?/^\d+$/:/^\d+(?:[.,]\d{1,4})?$/).test(value))throw Error('LJSE_NUMBER');
  return Number(value.replace(',','.'));
}

export function inspectLjubljana(date,proof,bytes,catalog){
  if(!validSessionDate(date)||!sessionCalendar('XLJU',date).open)throw Error('LJSE_SESSION');
  if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>8000000||
     proof?.url!=='https://www.ljse.si/datoteke/BTStecajEUR.txt'||
     proof.sha256!==createHash('sha256').update(bytes).digest('hex'))throw Error('LJSE_PROOF');
  // Byte offsets only. Reject shifted fields rather than guessing a different encoding.
  const lines=Map.groupBy(bytes.toString('latin1').split(/\r?\n/),s=>column(s,2,4));
  const header=lines.get('0002'),type=lines.get('0001');
  if(type?.length!==1||column(type[0],7,3)!=='110'||header?.length!==1||
     column(header[0],7,10)!==local(date)||column(header[0],41,11)!=='XLJU')throw Error('LJSE_HEADER');
  const rows=new Map();
  for(const line of lines.get('0020')??[]){
    if(line.length<15)throw Error('LJSE_TRUNCATED');
    const kind=column(line,12,4);
    if(!['C','P'].includes(kind))continue;
    if(line.length<584)throw Error('LJSE_TRUNCATED');
    const isin=column(line,26,20),symbol=column(line,17,8),tier=column(line,7,4);
    if(!isValidIsin(isin)||!symbol||!tier||rows.has(isin))throw Error('LJSE_IDENTITY');
    const identity=lineStatus(catalog,'XLJU',isin,{symbol,currency:'EUR'});
    const last=column(line,163,10),open=number(column(line,238,15)),close=number(column(line,254,15));
    const volume=number(column(line,270,12),true),trades=number(column(line,573,12),true);
    const status=identity!=='MATCH'?identity:!['15','16','17'].includes(tier)?'TIER_REVIEW':
      last!==local(date)?'SESSION_UNVERIFIED':volume===null||trades===null?'VOLUME_UNKNOWN':
      !volume||!trades?(volume||trades?'VOLUME_CONFLICT':'ZERO_REVIEW'):
      !open||!close?'PRICE_MISSING':'CANDIDATE';
    const row={mic:'XLJU',date,isin,symbol,tier,kind,currency:'EUR',status,archiveEligible:false};
    if(status==='CANDIDATE')Object.assign(row,{open,close,volume,trades});
    rows.set(isin,row);
  }
  if(!rows.size)throw Error('LJSE_EMPTY');
  return rows;
}
