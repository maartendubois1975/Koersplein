import { dailyRow, dailyState, carriedDailyPrices, reviewedSessionClose, reviewedOpeningReference, listingIdentity } from '../../daily-session-view.mjs';

// Price display completeness is separate from execution/OHLCV completeness.
// This projection never fills a price or changes an archived assessment.
export function recentSessionCoverage({ catalog, sessions, snapshots, openingReviews, size = 14 }) {
  if (!Number.isInteger(size) || size < 1 || size > 60) throw Error('INVALID_RECENT_SESSION_WINDOW');
  const dates = sessions.slice(-size), repairs = [], days = [];
  for (const date of dates) {
    const snapshot = snapshots.get(date);
    const counts = { traded: 0, referencePairs: 0, closeOnly: 0, unverified: 0, missing: 0, notListed: 0 };
    for (const share of catalog.shares) {
      const identity = listingIdentity(share, catalog.mic, date);
      if (share.listingDate && date < share.listingDate || share.listingEnd && date > share.listingEnd.lastTradingDate) {
        counts.notListed++; continue;
      }
      let reason;
      if (!snapshot) { counts.missing++; reason = 'SESSION_ARCHIVE_MISSING'; }
      else {
        const state = dailyState(snapshot, share, catalog.mic);
        if (state?.status === 'NOT_LISTED') { counts.notListed++; continue; }
        if (dailyRow(snapshot, share, catalog.mic)) { counts.traded++; continue; }
        const carried = carriedDailyPrices(state);
        const close = reviewedSessionClose(state);
        const opening = reviewedOpeningReference(openingReviews, state, catalog.mic);
        if (carried || opening && close) { counts.referencePairs++; continue; }
        if (close) { counts.closeOnly++; reason = 'OPENING_EVIDENCE_REQUIRED'; }
        else { counts.unverified++; reason = 'SESSION_PRICE_EVIDENCE_REQUIRED'; }
        repairs.push({ date, ...identity, reason, status: state?.status ?? 'ROW_MISSING',
          sourceReason: state?.reasonCode ?? null });
        continue;
      }
      repairs.push({ date, ...identity, reason, status: 'ARCHIVE_MISSING', sourceReason: null });
    }
    const applicable = catalog.shares.length - counts.notListed;
    const completePairs = counts.traded + counts.referencePairs;
    days.push({ date, archived: Boolean(snapshot), applicable, completePairs, ...counts,
      complete: completePairs === applicable });
  }
  return { targetSessions: size, assessedSessions: dates.length, from: dates[0] ?? null, through: dates.at(-1) ?? null,
    archivedSessions: days.filter(d => d.archived).length, completeSessions: days.filter(d => d.complete).length,
    completePairs: days.reduce((n,d) => n + d.completePairs, 0),
    referencePairs: days.reduce((n,d) => n + d.referencePairs, 0),
    applicablePairs: days.reduce((n,d) => n + d.applicable, 0), days, repairs };
}
