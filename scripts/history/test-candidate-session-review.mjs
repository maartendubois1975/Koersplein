import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { reviewCandidateSession } from './candidate-session-review.mjs';
import { archiveApprovedSessions } from '../cloudflare/archive-approved-session.mjs';
import { publishTestHistory } from './publish-test-history.mjs';
const read = file => fs.readFile(file).then(JSON.parse);
const now = new Date('2026-11-29T12:00:00Z');
const root = await fs.mkdtemp(join(os.tmpdir(), 'candidate-source-chain-'));
try {
  for (const [market, name, catalogFile, expected] of [
    ['XOSL', 'oslo', 'research/oslo/2026-11-28/candidate-companies.json', { TRADED: 233, NO_TRADES: 11 }],
    ['XMIL', 'milan', 'research/milan/2026-11-26/approved-companies.json', { TRADED: 313, NO_TRADES: 45, SESSION_UNVERIFIED: 2 }],
  ]) {
    const base = 'research/connection/2026-11-29/' + name;
    const proof = await read(base + '/provenance.json');
    for (const [file, hash] of Object.entries(proof.files)) {
      assert.equal(createHash('sha256').update(await fs.readFile(base + '/' + file)).digest('hex'), hash, file);
    }
    const catalog = await read(catalogFile), tape = await read(base + '/trade-audit.json');
    const evidence = JSON.parse(gunzipSync(await fs.readFile(base + '/official-source.json.gz')));
    const result = await reviewCandidateSession(catalog, evidence, tape, { now });
    assert.deepEqual(result.snapshot.counts, expected);
    const probe = structuredClone(evidence);
    const first = probe.results[0];
    const original = first.quote;
    const index = catalog.shares.findIndex(s => s.isin === first.isin);
    for (const [patch, code] of [
      [null, 'MISSING_QUOTE'], [{identityMatch:'false'}, 'IDENTITY'],
      [{currency:'secret'}, 'CURRENCY'], [{sourceUrl:'secret'}, 'URL'],
      [{sourceSha256:[original.sourceSha256]}, 'HASH'], [{retrievedAt:null}, 'TIME_INVALID'],
      [{retrievedAt:'2099-01-01'}, 'TIME_FUTURE'],
      [{identityMatch:false,currency:'secret',sourceUrl:'<private>',raw:'secret'}, 'IDENTITY,CURRENCY,URL']
    ]) {
      first.quote = patch && {...original,...patch};
      await assert.rejects(reviewCandidateSession(catalog, probe, tape, {now}), {
        message: 'CANDIDATE_QUOTE_IDENTITY_MISMATCH catalogIndex=' + index + ' failed=' + code
      });
    }
    // Collector order must not become the diagnostic catalog position.
    const reordered = structuredClone(evidence);
    const target = reordered.results.shift();
    reordered.results.splice(index === 0 ? 1 : 0, 0, target);
    target.quote = null;
    await assert.rejects(reviewCandidateSession(catalog, reordered, tape, {now}), {
      message: 'CANDIDATE_QUOTE_IDENTITY_MISMATCH catalogIndex=' + index + ' failed=MISSING_QUOTE'
    });
    target.mic = target.mic === 'XOSL' ? 'MTAA' : 'XOSL';
    await assert.rejects(reviewCandidateSession(catalog, reordered, tape, {now}), /CANDIDATE_SOURCE_IDENTITY_MISMATCH/);
    const noTrade = result.snapshot.results.find(row => row.status === 'NO_TRADES');
    const laterQuote = structuredClone(evidence);
    const zeroVolumeSource = laterQuote.results.find(row => row.isin === noTrade.isin);
    zeroVolumeSource.quote.lastTradeDate = '2026-11-28';
    const afterLaterTrade = await reviewCandidateSession(catalog, laterQuote, tape, { now });
    const unconfirmed = afterLaterTrade.snapshot.results.find(row => row.isin === noTrade.isin);
    assert.equal(unconfirmed.status, 'SESSION_UNVERIFIED');
    assert.equal(unconfirmed.reasonCode, 'CANDIDATE_ZERO_VOLUME_NEEDS_DATED_TRADE_PROOF');
    assert.equal(unconfirmed.bar, null);

    const traded = result.snapshot.results.find(row => row.status === 'TRADED');
    const laterNotice = { isin: traded.isin, mic: traded.mic, executionDate: evidence.session,
      publicationDate: '2026-11-28', tradeId: 'regression-later-cancellation', modification: 'CANC' };
    const laterReview = await reviewCandidateSession(catalog, evidence, tape, { now, laterTradeNotices: [laterNotice] });
    const affected = laterReview.snapshot.results.find(row => row.isin === traded.isin);
    assert.equal(affected.status, 'SESSION_UNVERIFIED');
    assert.equal(affected.reasonCode, 'CANDIDATE_LATER_TRADE_NOTICE_REQUIRES_REVIEW');
    assert.equal(affected.bar, null);
    assert.deepEqual(laterReview.snapshot.results.filter(row => row.isin !== traded.isin), result.snapshot.results.filter(row => row.isin !== traded.isin));
    const appliedTape = structuredClone(tape);
    appliedTape.cancelledTradeIds = [{ isin: traded.isin, mic: traded.mic, tradeId: laterNotice.tradeId }];
    const appliedReview = await reviewCandidateSession(catalog, evidence, appliedTape, { now, laterTradeNotices: [laterNotice] });
    assert.deepEqual(appliedReview.snapshot.results, result.snapshot.results);
    appliedTape.listings.find(row => row.isin === traded.isin).totalVolume++;
    const volumeConflict = await reviewCandidateSession(catalog, evidence, appliedTape, { now, laterTradeNotices: [laterNotice] });
    const conflicted = volumeConflict.snapshot.results.find(row => row.isin === traded.isin);
    assert.equal(conflicted.status, 'SESSION_UNVERIFIED');
    assert.equal(conflicted.reasonCode, 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED');
    assert.equal(conflicted.evidence.priceVerification.open, traded.bar.open);
    assert.equal(conflicted.evidence.priceVerification.close, traded.bar.close);
    assert.equal(conflicted.bar, null);
    const priceConflictTape = structuredClone(appliedTape);
    priceConflictTape.listings.find(row => row.isin === traded.isin).first.price += 1;
    const priceConflict = await reviewCandidateSession(catalog, evidence, priceConflictTape, { now });
    const unsafe = priceConflict.snapshot.results.find(row => row.isin === traded.isin);
    assert.equal(unsafe.reasonCode, 'CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED');
    assert.equal(unsafe.evidence.priceVerification, undefined);


    await assert.rejects(reviewCandidateSession(catalog, evidence, tape, { now,
      laterTradeNotices: [{ ...laterNotice, executionDate: '2026-11-26' }] }), /LATER_NOTICE_CONTEXT_MISMATCH/);

    assert.equal(result.summary.publicationApproved, false);
    const stored = await read(base + '/summary.json');
    for (const [key, value] of Object.entries(result.summary)) assert.deepEqual(value, stored[key], key);
    const inputDir = join(root, market, 'input'), dataDir = join(root, market, 'data');
    const historyDir = join(dataDir, 'history');
    await fs.mkdir(inputDir, { recursive: true }); await fs.mkdir(historyDir, { recursive: true });
    await fs.writeFile(join(inputDir, 'daily-session-' + market + '.json'), JSON.stringify(result.snapshot));
    const options = { inputDir, dataDir, markets: [market], loadCatalog: async () => catalog };
    const archived = await archiveApprovedSessions(options);
    assert.deepEqual(archived.errors, []); assert.deepEqual(archived.conflicts, []);
    const file = join(dataDir, 'daily-session-' + market + '.json');
    const saved = await fs.readFile(file, 'utf8');
    await archiveApprovedSessions(options); assert.equal(await fs.readFile(file, 'utf8'), saved);
    const projected = await publishTestHistory({ markets: [{ ...catalog, canonicalHistoryOnly: true }], historyDir,
      outputDir: join(root, market, 'public'), now, fetchImpl() { throw Error('NETWORK_FORBIDDEN'); } });
    assert.equal(projected[market], expected.TRADED);
    const sample = result.snapshot.results.find(row => row.status === 'TRADED');
    const chart = await read(join(root, market, 'public', sample.mic + ':' + sample.isin + '.json'));
    assert.equal(chart.bars.length, 1); assert.equal(chart.bars[0].date, evidence.session);
    for (const [mutate, error] of [
      [e => { e.results[0].raw += ' '; }, /SOURCE_BYTES_CHANGED/],
      [e => { e.results[0].currency = 'USD'; }, /IDENTITY_MISMATCH/],
      [e => { e.results[0].quote.retrievedAt = 'invalid'; }, /QUOTE_IDENTITY_MISMATCH/],
      [e => { e.results[0].rows = []; }, /SOURCE_PROJECTION_CHANGED/],
    ]) {
      const changed = structuredClone(evidence); mutate(changed);
      await assert.rejects(reviewCandidateSession(catalog, changed, tape, { now }), error);
    }
    if (market === 'XMIL') {
      const instrumentSource = JSON.parse(gunzipSync(await fs.readFile(
        'research/connection/2026-11-29/listing-history/IT0005733040-EXGM.json.gz',
      )));
      const withRawQuote = structuredClone(evidence);
      const orange = withRawQuote.results.find(row => row.isin === 'IT0005733040');
      orange.quote = instrumentSource.quote;
      const rawCheck = await reviewCandidateSession(catalog, withRawQuote, tape, { now });
      assert.equal(rawCheck.snapshot.results.find(row => row.isin === orange.isin).status, 'NO_TRADES');
      const changedQuote = structuredClone(withRawQuote);
      changedQuote.results.find(row => row.isin === orange.isin).quote.lastTradeDate = '2026-11-20';
      await assert.rejects(reviewCandidateSession(catalog, changedQuote, tape, { now }), /QUOTE_PROJECTION_CHANGED/);
      orange.quote.raw += ' ';
      await assert.rejects(reviewCandidateSession(catalog, withRawQuote, tape, { now }), /QUOTE_BYTES_CHANGED/);
      const exchangeReview = await read(base + '/exchange-corroboration.json');
      const corroborated = await reviewCandidateSession(catalog, evidence, tape, { now, exchangeReview });
      assert.deepEqual(corroborated.snapshot.counts, { TRADED: 315, NO_TRADES: 45 });
      assert.equal(corroborated.summary.definitionUnresolved, 2);
      assert.equal(corroborated.summary.unconfirmed, 0);
      assert.equal(corroborated.summary.publicationApproved, false);
      for (const listing of exchangeReview.listings) {
        const original = corroborated.listings.find(row => row.isin === listing.isin);
        const accepted = corroborated.snapshot.results.find(row => row.isin === listing.isin);
        assert.equal(original.executionMatches, false);
        assert.equal(accepted.status, 'TRADED');
        for (const [field, value] of Object.entries(listing.values)) assert.equal(accepted.bar[field], value);
      }
      await fs.writeFile(join(inputDir, 'daily-session-XMIL.json'), JSON.stringify(corroborated.snapshot));
      const savedCorroboration = await archiveApprovedSessions(options);
      assert.deepEqual(savedCorroboration.errors, []);
      assert.deepEqual(savedCorroboration.conflicts, []);
      const extendedCharts = await publishTestHistory({
        markets: [{ ...catalog, canonicalHistoryOnly: true }], historyDir, outputDir: join(root, market, 'public'),
        now, fetchImpl() { throw Error('NETWORK_FORBIDDEN'); },
      });
      assert.equal(extendedCharts.XMIL, 315);
      for (const change of [
        review => { review.listings[0].values.volume++; },
        review => { review.listings[0].sourceSha256 = 'a'.repeat(64); },
        review => { review.listings[1].sourceUrl = review.listings[0].sourceUrl; },
        review => { review.session = '2026-11-26'; },
      ]) {
        const review = structuredClone(exchangeReview); change(review);
        await assert.rejects(reviewCandidateSession(catalog, evidence, tape, { now, exchangeReview: review }), /CANDIDATE_EXCHANGE_REVIEW_/);
      }
      console.log('Two same-session Borsa Italiana checks replay for Milan through the research archive and chart path');
    }
    const contracts = await read('data/company-register-contracts.json');
    assert.equal(contracts.markets[market], undefined);
    assert.equal(stored.retainedHistory.firstListingCoverageVerified, false);
    console.log(market + ': complete source→collector→archive→chart replay, idempotency, source integrity and non-activation PASS');
  }
} finally { await fs.rm(root, { recursive: true, force: true }); }
const phase = await read('data/development-phase.json');
assert.equal(phase.researchEnabled, false);
const workflow = await fs.readFile('.github/workflows/approved-daily-session.yml', 'utf8');
assert(workflow.includes("needs.register.outputs.research_enabled == 'true'"));
const { auditEuronextFile } = await import('../audit/audit-euronext-trade-file.mjs');
const catalog = await read('research/oslo/2026-11-28/candidate-companies.json');
const tapeSample = (await fs.readFile('research/connection/2026-11-29/oslo/trade-sample.csv', 'utf8')).split('\n');
const sample = await auditEuronextFile(tapeSample, catalog.shares, '2026-11-27', 'XOSL', { listingDetails: true });
assert.deepEqual(Object.keys(sample.venues).sort(), ['MERK', 'XOAS', 'XOSL']);
assert(sample.eligibleRows > 0); assert.equal(sample.unqualifiedRows, 0);
for (const row of sample.listings) {
  assert.equal(row.finalIntervalVwap, null); assert.equal(row.finalIntervalVolume, 0);
  assert.deepEqual(row.closingPhasePrices, []);
}
console.log('Actual Oslo trade sample covers all three venues without Milan closing rules PASS');
