import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { compareVolume, officialRow } from './delayed-tape-replay.mjs';
import { tapeLink } from './session-followup.mjs';

const read = async file => JSON.parse(await readFile(file));
const same = (a,b) => a.isin === b.isin && a.mic === b.mic && a.symbol === b.symbol;
export function verifyTape(source, group) {
  if (source.csvSha256 !== group.csvSha256 || source.tape.session !== group.date ||
      source.tape.eligibleRows !== group.sourceRows) throw Error('ORIGINAL_TAPE_REQUIRED');
}

export async function recover(root, historyDir) {
  const base = 'research/admission/2026-12-12/';
  const { unresolved } = await read(base + 'session-followup.json');
  const { results } = await read(base + 'euronext-session-review.json');
  const groups = new Map();
  for (const item of unresolved) {
    const { date, symbol, isin, mic, archiveStatus } = item;
    const market = parentMic(mic);
    const daily = await read('research/admission/daily/' + date + '/' + market + '.json');
    const link = tapeLink(item, date, daily);
    if (item.tapeCsvSha256 !== link.tapeCsvSha256) throw Error('TAPE_PROVENANCE');
    const file = join(date, market, 'trade.zip');
    const group = groups.get(file) ?? { date, market, file, csvSha256: link.tapeCsvSha256,
      catalogSha256: daily.catalogSha256, sourceRows: daily.review.tapeRows, targets: [] };
    const embedded = link.reason === 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED';
    if (archiveStatus === 'VOLUME_EVIDENCE_REQUIRED' && !embedded) {
      const proof = await read('research/admission/daily/' + date + '/' + market + '-price-confirmations.json');
      if (proof.session !== date || proof.market !== market || proof.catalogSha256 !== daily.catalogSha256 ||
          proof.provenance.tapeCsvSha256 !== link.tapeCsvSha256 || proof.listings.filter(r => same(r,item)).length !== 1) {
        throw Error('PRICE_CONFIRMATION_REQUIRED');
      }
    }
    group.targets.push({ symbol, isin, mic, archiveStatus, priceEvidence: archiveStatus === 'VOLUME_EVIDENCE_REQUIRED' ? (embedded ? 'DAILY' : 'SUPPLEMENT') : 'OPEN' });
    groups.set(file, group);
  }
  for (const group of groups.values()) {
    const path = join(root, group.file);
    const info = await stat(path).catch(err => {
      if (err.code !== 'ENOENT') throw err;
      return null;
    });
    if (!info) { group.status = 'ORIGINAL_TAPE_REQUIRED'; continue; }
    const bytes = await readFile(candidateSessionMarkets[group.market].catalogFile);
    if (createHash('sha256').update(bytes).digest('hex') !== group.catalogSha256) throw Error('CATALOG_CHANGED');
    const source = await auditEuronextTapeZip(path, JSON.parse(bytes), group.date);
    verifyTape(source, group);
    group.status = 'TAPE_VERIFIED';
    for (const target of group.targets) {
      if (target.archiveStatus !== 'VOLUME_EVIDENCE_REQUIRED') {
        target.status = 'OPENING_REVIEW_REQUIRED';
        continue;
      }
      const trade = source.tape.listings.find(t => same(t,target));
      const official = await officialRow(results.find(r => same(r,target)), historyDir, group.date);
      target.comparison = compareVolume(trade, official.volume);
    }
  }
  return { publicationApproved: false, modelInput: false, groups: [...groups.values()] };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await recover(...process.argv.slice(2)), null, 2));
}
