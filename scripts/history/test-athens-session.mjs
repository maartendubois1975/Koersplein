import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { collectAthensSession } from './collect-athens-session.mjs';
import { openForwardArchive } from './candidate-forward-archive.mjs';

const catalog = JSON.parse(await fs.readFile('research/admission/athens/candidate-companies.json'));
const main = catalog.shares.filter(s => s.primaryMic === 'XATH');
const growth = catalog.shares.filter(s => s.primaryMic === 'ENAX');
const widths = [8, 15, 12, 12, 12, 16, 12, 12, 20, 8, 12, 10];
// Generated prices exercise both official file layouts. They are test fixtures.
const mainLine = s => s.symbol + ' 04/12/2026 1.65 - 6 1.75 1.55 9.50 3 1.60 ' + s.isin;
const growthLine = s => ['20261204', s.isin, 'GREEK', s.symbol, '16500', '6', '17500', '15500', '99000', '3', '16000', '0']
  .map((x, i) => x.padEnd(widths[i])).join(' ') + ' ';
const header = 'SYMBOL DATE CLOSE B/S VOLUME HIGH LOW VALUE TRANS OPEN ISIN';
const growthHeader = 'DATE ISIN SYMBOL(GR) SYMBOL(EN) PRICE VOLUME MAX MIN TRADE VALUE TRADES OPENING % CHANGE';
const input = lines => Buffer.from([header, ...lines, ''].join('\r\n'));
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072,
  publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const defaults = { session: '2026-12-04', regulated: input(main.map(mainLine)),
  growth: Buffer.from([growthHeader, ...growth.map(growthLine), ''].join('\r\n')),
  now: new Date('2026-12-05T05:00:00Z'), archiveOptions: { publicKey, keyId: createHash('sha256').update(publicKey).digest('hex') } };
const result = await collectAthensSession(defaults);
assert.deepEqual(result.counts, { TRADED: 89 });
assert.equal(result.publicationApproved, false);
assert.equal(result.rows, undefined);
const restored = openForwardArchive(result.forwardArchive, privateKey);
assert.equal(restored.rows.length, 89);
assert(restored.rows.every(r => r.open === 1.6 && r.close === 1.65 && r.currency === 'EUR'));
const lines = main.map(mainLine);
lines[0] = main[0].symbol + ' 04/12/2026 1.65 - 0 0 0 0 0 0 ' + main[0].isin;
const noTrade = await collectAthensSession({ ...defaults, regulated: input(lines) });
const noTradeRow = openForwardArchive(noTrade.forwardArchive, privateKey).rows.find(r => r.isin === main[0].isin);
assert.equal(noTradeRow.status, 'NO_TRADES');
assert.equal(noTradeRow.open, null);
assert.equal(noTradeRow.closeType, 'EXCHANGE_REFERENCE');
const missing = await collectAthensSession({ ...defaults, regulated: input(lines.slice(1)) });
assert.equal(missing.counts.SESSION_UNVERIFIED, 1);
const wrong = await collectAthensSession({ ...defaults, regulated: input(lines.map((line, i) => i ? line : line.replace(main[0].symbol, 'WRONG'))) });
assert.equal(wrong.unresolved[0].reasonCode, 'ATHENS_DAY_IDENTITY_MISSING');
await assert.rejects(collectAthensSession({ ...defaults, session: '2026-12-05' }), /SESSION_NOT_CLOSED/);
await assert.rejects(collectAthensSession({ ...defaults, regulated: Buffer.from('<html>maintenance</html>') }), /FILE_HEADER/);
console.log('Athens 82 main and 7 Growth identities, both day layouts, encrypted prices, missing identity and no-trade reference PASS');
