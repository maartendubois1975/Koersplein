import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { checkedForwardArchive, forwardArchiveEnabled, forwardSession, openForwardArchive, sealForwardArchive } from './candidate-forward-archive.mjs';

const catalog = JSON.parse(await readFile('research/milan/2026-11-26/approved-companies.json'));
const lookup = symbol => catalog.shares.find(share => share.symbol === symbol);
const [retired, successor, other] = ['ESIGM', 'INC', 'ISP'].map(lookup);
const session = '2026-12-03', market = 'XMIL', catalogSha256 = 'a'.repeat(64);
const row = ({ isin, primaryMic, symbol }, fields) => ({ isin, mic: primaryMic, symbol, ...fields });
const payload = await forwardSession(catalog, { market, session, results: [
  row(retired, { status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_LISTING_RETIRED' }),
  row(successor, { status: 'TRADED', bar: { open: 5.13, close: 5.29, volume: 7654 } }),
  row(other, { status: 'NO_TRADES' }),
] }, { results: [{ isin: other.isin, rows: [{ date: session, volume: 0, close: 2.43 }] }] }, {});
assert.equal(payload.rows.length, 2);
assert.equal(payload.rows[0].symbol, 'ESI');
assert.equal(payload.rows[0].closeType, 'EXCHANGE_SESSION_CLOSE');
assert.equal(payload.rows[1].open, null);
assert.equal(payload.rows[1].close, 2.43);
assert.equal(payload.rows[1].closeType, 'EXCHANGE_REFERENCE');
const confirmed = { method: 'OFFICIAL_OHLC_MATCHES_TRADE_TAPE', open: 2.4, close: 2.43 };
const partialSnapshot = { market, session, results: [row(other, {
  status: 'SESSION_UNVERIFIED', reasonCode: 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED',
  evidence: { priceVerification: confirmed },
})] };
const partialSource = { results: [{ isin: other.isin, rows: [{ date: session, open: 2.4, close: 2.43 }] }] };
const partial = await forwardSession(catalog, partialSnapshot, partialSource, {});
assert.equal(partial.rows[0].open, 2.4);
assert.equal(partial.rows[0].close, 2.43);
assert.equal(partial.rows[0].volume, null);
assert.equal(partial.rows[0].volumeStatus, 'UNVERIFIED');
assert.equal(partial.rows[0].status, 'SESSION_UNVERIFIED');
await assert.rejects(forwardSession(catalog, partialSnapshot,
  { results: [{ isin: other.isin, rows: [{ date: session, open: 2.5, close: 2.43 }] }] }, {}), /PRICE_SOURCE_MISMATCH/);
assert(!forwardArchiveEnabled('XMIL', '2026-12-02'));
assert(forwardArchiveEnabled('XMIL', session));
assert(forwardArchiveEnabled('XOSL', session));
assert(!forwardArchiveEnabled('XAMS', session));

const productionEnvelope = sealForwardArchive(payload, catalogSha256);
assert.deepEqual(checkedForwardArchive({ ...productionEnvelope, raw: payload }, market, session, catalogSha256), productionEnvelope);
assert.throws(() => checkedForwardArchive(productionEnvelope, 'XOSL', session, catalogSha256), /ARCHIVE_INVALID/);
assert.throws(() => checkedForwardArchive(productionEnvelope, market, session, 'b'.repeat(64)), /ARCHIVE_INVALID/);
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072,
  publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const material = { publicKey, keyId: createHash('sha256').update(publicKey).digest('hex') };
const a = sealForwardArchive(payload, catalogSha256, material), b = sealForwardArchive(payload, catalogSha256, material);
assert.equal(a.payloadSha256, b.payloadSha256);
assert.notEqual(a.ciphertext, b.ciphertext);
assert.deepEqual(openForwardArchive(a, privateKey), payload);
assert.throws(() => openForwardArchive({ ...a, session: '2026-12-04' }, privateKey));
assert.throws(() => openForwardArchive(productionEnvelope, privateKey), /KEY_MISMATCH/);
console.log('Forward collection starts December 3, retains source close types, respects the ESI boundary and independently seals/restores a session PASS');
