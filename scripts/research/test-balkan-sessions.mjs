import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const proof = JSON.parse(readFileSync('research/admission/2026-12-14/balkan-sessions.json'));
const { XSSE, XBLB, XBEL, XMNX, XMAE } = proof.markets;
assert.equal(proof.mode, 'RESEARCH_ONLY');
assert.deepEqual([proof.admitted, proof.archived, proof.confirmedNoTrade], [0, 0, 0]);
assert.equal(Object.keys(proof.sources).length, 101);
for (const source of Object.values(proof.sources)) {
  assert.match(source.sha256, /^[a-f0-9]{64}$/);
  assert.match(source.url, /^https:\/\//);
}
const sum = (market, key) => Object.values(market.sessions).reduce((n, r) => n + (r[key] ?? 0), 0);
assert.deepEqual(Object.keys(XSSE.sessions), Object.keys(XBLB.sessions));
assert.equal(Object.keys(XSSE.sessions).length, 44);
assert.equal(XSSE.sessions['2026-11-25'].emptyReport, 1);
assert.equal(sum(XSSE, 'ohlcv'), 144);
assert.equal(sum(XSSE, 'zeroReported'), 5760);
assert.equal(sum(XBLB, 'priceOnly'), 105);
assert.equal(XBEL.ohlcv, 5);
assert.equal(Object.values(XMNX.profiles).flatMap(r => r.priceOnly ?? []).length, 72);
assert.equal(XMAE.blocked.length, 2);
execFileSync('python3', ['-B', '-c', `
import runpy
m = runpy.run_path("scripts/research/balkan-sessions.py")
stamp = "/Date(1796943600000)/"
date = "2026-12-11"
row = dict(TradingDay=stamp, LastTradeDate=stamp, Trades=1, Volume=100,
           OpenPrice=3, MinPrice=2, MaxPrice=4, ClosePrice=4)
for change, expected in [({}, "ohlcv"), (dict(Volume=None), "volumeUnknown"),
                         (dict(Trades=0, Volume=0), "zeroReported"),
                         (dict(TradingDay=None), "dateMismatch"),
                         (dict(LastTradeDate=None), "tradeMismatch"),
                         (dict(MaxPrice=3), "invalidBar"), (dict(Volume=1.5), "invalidBar"),
                         (dict(OpenPrice=float("nan")), "invalidBar")]:
    assert m["classify"]({**row, **change}, date) == expected
assert m["isin"]("METECGRA8PG0") and not m["isin"]("METECGRA8PG1")
assert not any(map(m["eligible"], ["ZIF", "Fond", "ETF", "Holding", ""]))
`]);
console.log('Balkan session checks passed');
