import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { compareVolume, reconcile, officialRow } from './delayed-tape-replay.mjs';

const read = async path=>JSON.parse(await readFile(path));
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
export function bookReview(t, row) {
  const volume = compareVolume(t,row.volume);
  if (!t.first || !t.last || ![t.high,t.low,t.first.price,t.last.price].every(n=>Number.isFinite(n)&&n>0) ||
      t.modifications || t.unclassifiedVolume || t.lastCandidatePrices.length!==1) return {volume,status:'REVIEW'};
  const fields = {open:t.first.price,high:t.high,low:t.low,close:t.last.price};
  const differing = Object.keys(fields).filter(k=>fields[k]!==row[k]);
  return {volume,differing,status:!volume.agrees?'VOLUME_REVIEW':differing.length?'BOOK_DIFFERS':'BOOK_MATCH'};
}
export async function build(dir,history) {
  const {session,markets} = await read('research/admission/2026-12-12/delayed-tape-replay.json');
  const {results} = await read('research/admission/2026-12-12/euronext-session-review.json');
  const report = [];
  for (const m of markets) {
    const {catalogFile,segment} = candidateSessionMarkets[m.market];
    const daily = await read('research/admission/daily/'+session+'/'+m.market+'.json');
    const bytes = await readFile(catalogFile);
    const file = join(dir,segment+'.zip');
    if (hash(bytes)!==daily.catalogSha256 || hash(await readFile(file))!==m.zipSha256) throw Error('SOURCE_CHANGED');
    const catalog = JSON.parse(bytes);
    const {tape,csvSha256} = await auditEuronextTapeZip(file,catalog,session);
    if (csvSha256!==m.csvSha256) throw Error('CSV_CHANGED');
    reconcile(catalog,daily,tape,csvSha256);
    const checks = [];
    for (const {symbol,isin,mic} of m.comparisons) {
      const same = r=>r.symbol===symbol && r.isin===isin && r.mic===mic;
      const item = results.find(same);
      const row = await officialRow(item,history,session);
      checks.push({symbol,isin,mic,historyHash:item.sources[1].sha256,...bookReview(tape.listings.find(same),row)});
    }
    const distribution = {};
    for (const t of tape.listings) {
      const category = t.conflictingTradeIds?.length || t.modifications || t.unclassifiedVolume ? 'REVIEW' :
        !t.first ? 'NO_PLAIN_BOOK_TRADE' : t.lastCandidatePrices.length!==1 ? 'AMBIGUOUS_LAST' :
        t.bookVolume===t.totalVolume ? 'BOOK_ONLY' : 'MIXED';
      distribution[category]=(distribution[category]??0)+1;
    }
    report.push({market:m.market,csvSha256,distribution,checks});
  }
  return {session,publicationApproved:false,modelInput:false,officialCloseDerived:false,report};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
}
