import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const file = 'research/admission/2026-12-12/trevi-exit.json';
const raw = await readFile(file);
if (createHash('sha256').update(raw).digest('hex') !== '5dd2f6ea7d78977bf19e32876885358a5df2a0e784d5fe136bca7db1eda777e1') throw Error('TREVI_PROOF_CHANGED');
const event = JSON.parse(raw);
const same = row => row.mic === event.mic && row.isin === event.isin;

// Retrospective research only. Keep the original reviews and sealed references intact.
export function reviewTreviExit(catalog, recent, daily, pending, volumeReviews) {
  const shares = catalog.shares.filter(s => s.primaryMic === event.mic && s.isin === event.isin);
  if (catalog.mic !== event.market || shares.length !== 1 || shares[0].symbol !== event.symbol) {
    throw Error('TREVI_CATALOG_MISMATCH');
  }
  const excluded = [];
  for (const day of recent) {
    const { date } = day;
    if (date < event.suspended[0]) continue;
    const reason = date >= event.effectiveDate ? 'DELISTED' : 'SUSPENDED';
    if (!day.archived) {
      if (pending.filter(r => r.date === date && same(r) && r.reason === 'SESSION_ARCHIVE_MISSING').length !== 1) throw Error('TREVI_MISSING_SESSION');
      excluded.push({ date, reason, archivedReference: false, reviewSha256: null });
      continue;
    }
    const base = daily.get(date);
    if (!base) throw Error('TREVI_DAILY_MISSING');
    const { review } = base;
    const references = review.noTradeListings.filter(same);
    const unresolved = review.unresolved.filter(same);
    const gaps = pending.filter(r => r.date === date && same(r));
    const conflict = [...review.tradeConflicts, ...review.otherSessionNotices,
      ...volumeReviews.filter(r => r.date === date)].some(same);
    const row = references[0] ?? unresolved[0];
    if (conflict || references.length + unresolved.length !== 1 || row.symbol !== event.symbol ||
        gaps.length !== unresolved.length ||
        (references.length && row.lastTradeDate !== event.lastTradingDate) ||
        (unresolved.length && (reason !== 'DELISTED' ||
          row.reasonCode !== 'CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED' ||
          gaps[0].sourceReason !== row.reasonCode))) throw Error('TREVI_EXIT_CONFLICT ' + date);
    excluded.push({ date, reason, reviewSha256: base.sha256, archivedReference: Boolean(references.length) });
  }
  return { file, noticeId: event.noticeId, isin: event.isin, mic: event.mic, symbol: event.symbol,
    effectiveDate: event.effectiveDate, excluded };
}
