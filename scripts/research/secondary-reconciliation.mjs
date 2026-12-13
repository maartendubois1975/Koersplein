import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { columns, inspectSecondary } from './athens-history-check.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';
import { classify } from './euronext-session-review.mjs';

const read = async file => JSON.parse(await readFile('research/admission/'+file+'.json'));
export function compare(row, data, status) {
  const i = data.t.indexOf(row.date);
  if (i<0) return {date:row.date,status:'MISSING'};
  const volume = !Number.isSafeInteger(data.v[i]) || data.v[i]<0 || !Number.isSafeInteger(row.volume) || row.volume<0
    ? 'UNVERIFIED' : data.v[i]!==row.volume ? 'DIFFERENT' : row.volume===0 ? 'BOTH_ZERO_UNCONFIRMED' : 'SAME_POSITIVE';
  const fields = {open:'o',high:'h',low:'l',close:'c'};
  const differences = Object.keys(fields).filter(k=>row[k]!==data[fields[k]][i]);
  return {date:row.date,status,official:classify(row),volume,differences};
}

export async function build(dir, original, transfers) {
  const targets = (await read('2026-12-12/euronext-session-review')).results;
  const old = (await read('2026-12-13/transfer-coverage')).results;
  const greek = (await read('athens/secondary-history-2026-12-11')).results;
  const results = [];
  for (const item of [...targets,...old,...greek]) {
    const {symbol,isin,oldMic} = item;
    const mic = oldMic ?? item.mic;
    const exchange = greek.includes(item) ? 'ath' : ['EXGM','MTAA'].includes(mic) ? 'bit' : 'osl';
    const date = oldMic ? '2026-06-11' : item.sessions[0].date;
    const currency = exchange==='osl'?'NOK':'EUR';
    const load = async type=>{
      const file = join(dir,symbol+'-'+type);
      return {raw:await readFile(file,'utf8'),observedAt:(await stat(file)).mtime.toISOString()};
    };
    const history = await load('history');
    const check = inspectSecondary({symbol,isin,mic,date},await load('company'),history,'2026-12-11',exchange,currency);
    const {sources,sessions,beforeAdmission} = check;
    const base = {symbol,isin,mic,exchange,currency,sources};
    if (exchange==='ath') {
      if (JSON.stringify(sessions)!==JSON.stringify(item.sessions)) throw Error('ATHENS_CHANGED');
      results.push({...base,repeatedStatuses:sessions.length});
      continue;
    }
    const source = item.sources[oldMic?0:1];
    const key = isin+'-'+mic;
    const bytes = await readFile(oldMic?join(transfers,key):join(original,key+'getHistoricalPricePopup'));
    if (!source.url.endsWith('/'+key) || createHash('sha256').update(bytes).digest('hex')!==source.sha256) throw Error('OFFICIAL_SOURCE');
    const rows = parseEuronextHistoryRows(decodeEuronextBody(bytes.toString()),{includePriceDefinitions:true});
    const data = columns(history.raw);
    const days = oldMic ? sessions.filter(s=>s.date<=item.end) : item.sessions;
    const checks = days.map(day=>{
      const found = rows.filter(r=>r.date===day.date);
      const secondary = sessions.find(s=>s.date===day.date);
      if (found.length!==1 || !secondary || (!oldMic && classify(found[0])!==day.observation)) throw Error('SESSION_KEY '+symbol+day.date);
      return compare(found[0],data,secondary.status);
    });
    const exceptions = checks.filter(c=>c.volume!=='SAME_POSITIVE' || c.differences.length ||
      c.official!=='POSITIVE_IN_RANGE' || c.status!=='POSITIVE_VOLUME_INDICATION');
    results.push({...base,officialSha256:source.sha256,venueUnresolved:!!oldMic,
      dates:days.map(d=>d.date),priorDates:item.sessions?.length>3 ? beforeAdmission : [],start:days[0].date,end:days.at(-1).date,
      checked:checks.length,exact:checks.length-exceptions.length,exceptions});
  }
  return {retrospectiveOnly:true,volumeVerified:false,importAllowed:false,modelInput:false,publicationApproved:false,results};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
}
