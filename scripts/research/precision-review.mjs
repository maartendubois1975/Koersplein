import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { columns } from './athens-history-check.mjs';
import { compare } from './secondary-reconciliation.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows } from '../history/providers/euronext-live.mjs';

const read = async file=>JSON.parse(await readFile('research/admission/2026-12-13/'+file+'.json'));
async function pinned(file,sha) {
  const raw = await readFile(file);
  if (createHash('sha256').update(raw).digest('hex')!==sha) throw Error('PRECISION_SOURCE');
  return raw.toString();
}
// Adjacent IEEE-754 encodings for strictly positive quantities. Never round into the archive.
export function floatDistance(reference, observed) {
  if (!Number.isSafeInteger(reference) || reference<=0 || !Number.isFinite(observed) ||
      observed<=0 || Number.isInteger(observed)) return null;
  const bits = n=>new BigUint64Array(new Float64Array([n]).buffer)[0];
  const delta = bits(reference)-bits(observed);
  return delta<0n ? -delta : delta;
}
export function explain(row,data,issue) {
  const i = data.t.indexOf(row.date);
  if (i<0 || !isDeepStrictEqual(compare(row,data,issue.status),issue)) throw Error('PRECISION_DRIFT');
  if (issue.volume==='BOTH_ZERO_UNCONFIRMED') return 'ZERO_REQUIRES_PROOF';
  if (issue.official==='INCOMPLETE_POSITIVE') return 'INCOMPLETE_OFFICIAL';
  if (issue.volume==='DIFFERENT') return 'VOLUME_CONFLICT';
  if (!issue.differences.length) {
    const steps = floatDistance(row.volume,data.v[i]);
    if (steps===1n) return "ADJACENT_FLOAT";
    if (steps===2n) return "TWO_FLOAT_STEPS";
  }
  if (issue.volume==='SAME_POSITIVE' && issue.differences.join()==='high' &&
      Number(row.high.toFixed(2))===data.h[i]) return 'HIGH_COMPATIBLE_WITH_TWO_DECIMALS';
  return 'REVIEW';
}
export async function build(dir,history,old) {
  const {results} = await read('secondary-reconciliation');
  const {report,session} = await read('book-evidence');
  const {windows} = await read('secondary-impact');
  const cases = [];
  for (const r of results.filter(x=>x.exceptions?.length)) {
    const {symbol,isin,mic,venueUnresolved} = r;
    const data = columns(await pinned(join(dir,symbol+'-history'),r.sources[1].sha256));
    const key = isin+'-'+mic;
    const raw = await pinned(venueUnresolved?join(old,key):join(history,key+'getHistoricalPricePopup'),r.officialSha256);
    const rows = parseEuronextHistoryRows(decodeEuronextBody(raw),{includePriceDefinitions:true});
    const same = x=>x.symbol===symbol && x.isin===isin && x.mic===mic;
    for (const issue of r.exceptions) {
      const {date} = issue;
      const found = rows.filter(x=>x.date===date);
      if (found.length!==1) throw Error('PRECISION_DATE');
      const book = date===session && report.flatMap(m=>m.checks).find(same);
      if (book && book.historyHash!==r.officialSha256) throw Error('BOOK_SOURCE');
      const releases = windows.filter(w=>same(w) && [w.left,w.right].some(s=>s?.date===date)).map(w=>w.id);
      cases.push({symbol,isin,mic,date,venueUnresolved,reason:explain(found[0],data,issue),
        book:book?.status??null,releases});
    }
  }
  return {retrospectiveOnly:true,importAllowed:false,modelInput:false,publicationApproved:false,cases};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
}
