import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parentMic } from '../history/market-definitions.mjs';
import { firstYearArchive } from './first-year-archive.mjs';
import { releases, windows } from './first-year-windows.mjs';

const read = async file => JSON.parse(await readFile(file));
const same = (a,b) => a.mic === b.mic && a.isin === b.isin && a.symbol === b.symbol;

export function tapeLink(record, date, daily) {
  const { review } = daily;
  const conflicts = review.unresolved.filter(r => same(r, record));
  if (daily.market !== parentMic(record.mic) || daily.session !== date || review.session !== date ||
      review.market !== daily.market || conflicts.length !== 1 ||
      !/^[a-f0-9]{64}$/.test(review.provenance.tapeCsvSha256)) throw Error('TAPE_LINK_MISMATCH');
  return { date, symbol: record.symbol, mic: record.mic, isin: record.isin,
    reason: conflicts[0].reasonCode, tapeCsvSha256: review.provenance.tapeCsvSha256 };
}

export function trace(listing, record, events) {
  if (!same(listing, record) || listing.sessions.length !== record.sessions.length) throw Error('SESSION_IDENTITY');
  const checks = record.sessions.map(({date, archiveStatus, observation}, i) => {
    const original = listing.sessions[i];
    if (original.date !== date || original.status !== archiveStatus) throw Error('SESSION_DRIFT');
    if (['DAILY_TRADE','VERIFIED_BAR'].includes(archiveStatus) && observation !== 'POSITIVE_IN_RANGE' ||
        archiveStatus === 'NO_TRADE' && observation !== 'ZERO_REQUIRES_DATED_PROOF') throw Error('SOURCE_CONFLICT');
    return { date, archiveStatus, observation };
  });
  const followup = windows(listing, events, false).rows.map(({id,after}) => {
    const start = checks.findIndex(c => c.date === after?.date);
    const days = start < 0 ? [] : checks.slice(start, start + 3);
    return { id, dates: days.map(d => d.date), complete: days.length === 3,
      confirmedNoTrade: days.filter(d => d.archiveStatus === 'NO_TRADE').map(d => d.date),
      pending: days.filter(d => !['DAILY_TRADE','VERIFIED_BAR','NO_TRADE'].includes(d.archiveStatus)).map(d => d.date),
      threeObserved: days.length === 3 && days.every(d => ['VERIFIED_BAR','DAILY_TRADE'].includes(d.archiveStatus)) };
  });
  const pending = checks.filter(c => ['EVIDENCE_REQUIRED','PAIR_ONLY'].includes(c.archiveStatus)).map(c => ({
    ...c, affectedReleases: followup.filter(r => r.pending.includes(c.date)).map(r => r.id)
  })).sort((a,b) => b.affectedReleases.length - a.affectedReleases.length || a.date.localeCompare(b.date));
  return { symbol: listing.symbol, mic: listing.mic, isin: listing.isin, followup, pending };
}

export async function build() {
  const audit = await firstYearArchive('2026-12-12T17:00:00Z');
  const events = (await releases()).filter(e => Date.parse(e.available_at) <= Date.parse(audit.asOf));
  const { results } = await read('research/admission/2026-12-12/euronext-session-review.json');
  const listings = audit.listings.map(l => trace(l, results.find(r => same(l,r)), events));
  const unresolved = [];
  for (const market of audit.markets) {
    for (const entry of [...market.pending, ...market.volumeReviews]) {
      const record = results.find(r => same(r,entry));
      const observation = record?.sessions.find(s => s.date === entry.date && s.archiveStatus === entry.reason);
      if (!observation) throw Error('MISSING_REVIEW_ROW');
      const daily = await read('research/admission/daily/' + entry.date + '/' + market.market + '.json');
      unresolved.push({ ...tapeLink(record, entry.date, daily), ...observation });
    }
  }
  return { retrospectiveOnly: true, publicationApproved: false, modelInput: false, listings, unresolved };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(), null, 2));
}
