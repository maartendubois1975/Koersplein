import assert from 'node:assert/strict';
import { inspectPublishedTapeCoverage } from '../audit/audit-euronext-trade-file.mjs';
import { assessTapeReference } from './review-archive-zero-trade-tape.mjs';
import { carriedDailyPrices, sessionSnapshotAt } from '../../daily-session-view.mjs';
import { officialVolumeContradictsNoTrade } from './session-evidence-review.mjs';

const day = '2026-12-02', priorDay = '2026-12-01', isin = 'FR001400QW73', mic = 'XMLI';
const header = ['notice', 'TradingDateTime,PublicationDateTime,MifidInstrumentID,Venue'];
const row = '2026-12-02T10:00:00Z,2026-12-02T10:00:00Z,FR0000064735,XMLI';
const format = date => ({ isin, mic, symbol: 'MLIME', status: 'SESSION_UNVERIFIED',
  sourceClose: { date, isin, mic, close: 5.45, volume: 0, kind: 'OFFICIAL_REFERENCE',
    sourceUrl: 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + isin + '-' + mic, sourceSha256: 'a'.repeat(64) } });
const target = format(day), prior = format(priorDay);
const clean = inspectPublishedTapeCoverage([...header, row], day, [isin]);
assert.deepEqual(clean, { venueRows: { XMLI: 1 }, hits: [] });
assert.equal(assessTapeReference(target, day, prior, priorDay, clean), null);
const hit = '2026-12-01T10:00:00Z,2026-12-02T10:00:00Z,' + isin + ',XOFF';
assert.equal(assessTapeReference(target, day, prior, priorDay,
  inspectPublishedTapeCoverage([...header, row, hit], day, [isin])), 'TAPE_CONTAINS_INSTRUMENT_NOTICE');
assert.throws(() => inspectPublishedTapeCoverage([...header, row.replaceAll(day, priorDay)], day, [isin]), /MISMATCH/);
assert.equal(assessTapeReference(target, day, prior, priorDay, { ...clean, venueRows: { XPAR: 15 } }), 'NO_SAME_DAY_ACTIVITY_ON_LISTING_VENUE');
assert.equal(assessTapeReference(target, day, { ...prior, isin: 'FR0000064735' }, priorDay, clean), 'PREVIOUS_IDENTITY_NOT_VERIFIED');
assert.equal(assessTapeReference(target, day, { ...prior, sourceClose: { ...prior.sourceClose, close: 4 } }, priorDay, clean), 'NO_MATCHING_PREVIOUS_SESSION_REFERENCE');
assert.equal(assessTapeReference({ ...target, sourceClose: { ...target.sourceClose, volume: 1 } }, day, prior, priorDay, clean), 'NO_VERIFIED_ZERO_VOLUME_REFERENCE');

const saved = { ...target, status: 'NO_TRADES', date: day, lastConfirmedBar: { date: priorDay, open: 4, high: 4, low: 4, close: 4, volume: 1 },
  evidence: { date: day, openingReference: 5.45, referenceClose: 5.45, previousSession: priorDay, verification: 'OFFICIAL_ZERO_VOLUME_AND_DATED_TRADE_TAPE',
    scope: 'RETROSPECTIVE_SESSION_STATUS_ONLY', knownAt: '2026-12-03T05:30:00Z' }, priorUnverifiedEvidence: target };
assert.equal(carriedDailyPrices(saved).open, 5.45);
assert.equal(sessionSnapshotAt({ results: [saved] }, '2026-12-02T22:00:00Z').results[0].status, 'SESSION_UNVERIFIED');
const positive = { ...target, sourceClose: { ...target.sourceClose, kind: 'OFFICIAL_CLOSING_VALUE', volume: 72332 } };
assert.equal(officialVolumeContradictsNoTrade(positive, day), true);
assert.equal(officialVolumeContradictsNoTrade(positive, priorDay), false);
assert.equal(officialVolumeContradictsNoTrade(target, day), false);
console.log('Dated transaction-tape absence, prior reference and published positive-volume veto: PASS');
