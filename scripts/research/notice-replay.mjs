import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { ledger } from './session-ledger.mjs';
import { candidateReviewContext } from '../history/archive-candidate-session-reviews.mjs';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { officialRow, compareVolume } from './delayed-tape-replay.mjs';

const read=async file=>JSON.parse(await readFile('research/admission/'+file+'.json'));
const same=(a,b)=>a.isin===b.isin && a.mic===b.mic && a.symbol===b.symbol;
export function assess(original,replayed,expected,volume) {
  if (!same(original,replayed) || !Number.isSafeInteger(expected) || expected<1 ||
      original.modifications || replayed.modifications) throw Error('NOTICE_TARGET');
  const before=compareVolume(original,volume), after=compareVolume(replayed,volume);
  const added=replayed.trades-original.trades;
  if (!Number.isSafeInteger(added) || added<0 || added>expected ||
      (added===0 && replayed.totalVolume!==original.totalVolume) ||
      (added>0 && replayed.totalVolume<=original.totalVolume)) throw Error('NOTICE_DELTA');
  return {added,duplicates:expected-added,matchedBefore:before.agrees,matchedAfter:after.agrees};
}

async function load(root,date,catalog) {
  const file=join(root,date,'XOSL','trade.zip');
  const {review}=await read('daily/'+date+'/XOSL');
  const csv=review.provenance.tapeCsvSha256;
  try { await stat(file); }
  catch (error) {
    if (error.code==='ENOENT') return {date,csv};
    throw error;
  }
  const {tape,csvSha256}=await auditEuronextTapeZip(file,catalog,date);
  if (csvSha256!==csv || tape.eligibleRows!==review.tapeRows || tape.unqualifiedRows ||
      !isDeepStrictEqual(tape.otherSessionNotices,review.otherSessionNotices)) throw Error('NOTICE_FILE');
  return {date,csv,tape,file};
}
export async function build(root,history) {
  const {notices}=await ledger('XOSL');
  const {catalog}=await candidateReviewContext('XOSL','2026-12-11');
  const {results}=await read('2026-12-12/euronext-session-review');
  const pairs=[];
  for(const date of new Set(notices.map(n=>n.executionDate))){
    const group=notices.filter(n=>n.executionDate===date);
    const publication=group[0].publicationDate;
    if(group.some(n=>n.publicationDate!==publication)) throw Error('NOTICE_MULTIPLE_DAYS');
    const first=await load(root,date,catalog), second=await load(root,publication,catalog);
    const missing=[first,second].filter(d=>!d.tape).map(d=>d.date);
    let replay;
    if(!missing.length){
      replay=await auditEuronextTapeZip(first.file,catalog,date,{laterPublications:[{session:publication,file:second.file}]});
      if(replay.csvSha256!==first.csv || replay.correctionSources[0].tapeCsvSha256!==second.csv ||
          replay.tape.unqualifiedRows) throw Error('NOTICE_REPLAY_SOURCE');
    }
    const targets=[];
    for(const symbol of new Set(group.map(n=>n.symbol))){
      const selected=group.filter(n=>n.symbol===symbol);
      const item=results.find(r=>same(r,selected[0]));
      if(!item || !selected.every(n=>same(n,item))) throw Error('NOTICE_KEY');
      const target={symbol,isin:item.isin,mic:item.mic,historyHash:item.sources[1].sha256,
        tradeIds:selected.map(n=>n.tradeId),status:'ORIGINAL_FILES_REQUIRED'};
      if(replay){
        const row=await officialRow(item,history,date);
        const get=t=>t.listings.find(r=>same(r,item));
        target.comparison=assess(get(first.tape),get(replay.tape),selected.length,row.volume);
        target.status=target.comparison.matchedAfter?'VOLUME_MATCH_ONLY':'VOLUME_CONFLICT';
      }
      targets.push(target);
    }
    pairs.push({date,publication,executionCsv:first.csv,publicationCsv:second.csv,missing,targets});
  }
  return {publicationApproved:false,modelInput:false,importAllowed:false,pairs};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
}
