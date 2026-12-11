import fs from 'node:fs/promises';
import {candidateReferencePrices} from './candidate-price-reference-core.mjs';
import { constants, createCipheriv, createDecipheriv, createHash, createPublicKey, privateDecrypt, publicEncrypt, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { candidateRetirements } from './candidate-listing-history.mjs';

const config = JSON.parse(await fs.readFile(new URL('../../data/candidate-forward-archive.json', import.meta.url)));
const digest = value => createHash('sha256').update(value).digest('hex');
const hashPattern = /^[a-f0-9]{64}$/;
export function forwardArchiveEnabled(market, session) {
  return config.markets.includes(market) && validSessionDate(session) && session >= config.startSession;
}

export async function forwardSession(catalog, snapshot, evidence, provenance) {
  const { market, session } = snapshot;
  const retirements = await candidateRetirements(catalog);
  const byIsin = new Map(evidence.results.map(source => [source.isin, source]));
  const shares = new Map(catalog.shares.map(share => [share.isin, share]));
  const rows = snapshot.results.flatMap(({ isin, mic, symbol, status, bar, reasonCode, evidence: reviewEvidence }) => {
    if (retirements.some(event => event.effectiveDate <= session && mic === event.mic && isin === event.isin)) return [];
    const successor = retirements.find(event => event.effectiveDate <= session && isin === event.successorIsin && mic === event.mic);
    const source = byIsin.get(isin);
    const reference = status === 'NO_TRADES' && source?.rows.find(row => row.date === session && row.volume === 0);
    const referencePrices = reference && candidateReferencePrices(market, session, source.rows);
    const prices = status === 'SESSION_UNVERIFIED' &&
      reasonCode === 'CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED' && reviewEvidence?.priceVerification;
    const official = prices && source?.rows.find(row => row.date === session);
    if (prices && (prices.method !== 'OFFICIAL_OHLC_MATCHES_TRADE_TAPE' ||
        !Number.isFinite(prices.open) || prices.open <= 0 || !Number.isFinite(prices.close) || prices.close <= 0 ||
        prices.open !== official?.open || prices.close !== official?.close)) throw Error('CANDIDATE_CONFIRMED_PRICE_SOURCE_MISMATCH');

    return [{
      isin, mic, symbol: successor?.successorSymbol ?? symbol,
      currency: shares.get(isin).currency,
      status, open: status === 'TRADED' ? bar.open : prices ? prices.open : referencePrices ? referencePrices.openingReference : null,
      close: status === 'TRADED' ? bar.close : prices ? prices.close : reference ? reference.close : null,
      closeType: status === 'TRADED' || prices ? 'EXCHANGE_SESSION_CLOSE' : reference ? 'EXCHANGE_REFERENCE' : null,
      volume: status === 'TRADED' ? bar.volume : status === 'NO_TRADES' ? 0 : null,
      ...(referencePrices ? {openType:'PREVIOUS_OFFICIAL_CLOSE_REFERENCE',previousSession:referencePrices.previousSession,executedOpeningVerified:false} : {}),
      ...(prices ? { priceVerification: prices.method, volumeStatus: 'UNVERIFIED' } : {}),
      ...(reasonCode ? { reasonCode } : {}), ...(source?.sourceSha256 ? { sourceSha256: source.sourceSha256 } : {}),
    }];
  });
  return { schemaVersion: 1, market, session, adjusted: false, provenance, rows };
}

function context(record) {
  const { schemaVersion, market, session, catalogSha256, keyId, payloadSha256 } = record;
  return { schemaVersion, market, session, catalogSha256, keyId, payloadSha256 };
}

function encoded(value, min, max) {
  return typeof value === 'string' && value.length <= Math.ceil(max / 3) * 4 &&
    Buffer.from(value, 'base64').toString('base64') === value &&
    Buffer.from(value, 'base64').length >= min && Buffer.from(value, 'base64').length <= max;
}

export function checkedForwardArchive(record, market, session, catalogSha256) {
  if (!record || record.schemaVersion !== 1 || record.market !== market || record.session !== session ||
      !forwardArchiveEnabled(market, session) || record.catalogSha256 !== catalogSha256 ||
      !hashPattern.test(catalogSha256) || record.keyId !== config.keyId || !hashPattern.test(record.payloadSha256) ||
      !encoded(record.wrappedKey, 384, 384) || !encoded(record.iv, 12, 12) ||
      !encoded(record.tag, 16, 16) || !encoded(record.ciphertext, 1, 200_000)) throw Error('CANDIDATE_FORWARD_ARCHIVE_INVALID');
  return { ...context(record), wrappedKey: record.wrappedKey, iv: record.iv, tag: record.tag, ciphertext: record.ciphertext };
}

export function sealForwardArchive(payload, catalogSha256, { publicKey = config.publicKey, keyId = config.keyId } = {}) {
  if (!hashPattern.test(catalogSha256) || digest(publicKey) !== keyId) throw Error('CANDIDATE_FORWARD_ARCHIVE_KEY_INVALID');
  const bytes = Buffer.from(JSON.stringify(payload));
  const meta = { schemaVersion: 1, market: payload.market, session: payload.session, catalogSha256,
    keyId, payloadSha256: digest(bytes) };
  const key = randomBytes(32), iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(JSON.stringify(meta)));
  const ciphertext = Buffer.concat([cipher.update(gzipSync(bytes)), cipher.final()]);
  const wrappedKey = publicEncrypt({ key: publicKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  return { ...meta, wrappedKey: wrappedKey.toString('base64'), iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'), ciphertext: ciphertext.toString('base64') };
}

export function openForwardArchive(envelope, privateKey) {
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' });
  if (digest(publicKey) !== envelope.keyId) throw Error('CANDIDATE_FORWARD_ARCHIVE_KEY_MISMATCH');
  const key = privateDecrypt({ key: privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(envelope.wrappedKey, 'base64'));
  const cipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
  cipher.setAAD(Buffer.from(JSON.stringify(context(envelope))));
  cipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const bytes = gunzipSync(Buffer.concat([cipher.update(Buffer.from(envelope.ciphertext, 'base64')), cipher.final()]),
    { maxOutputLength: 2_000_000 });
  if (digest(bytes) !== envelope.payloadSha256) throw Error('CANDIDATE_FORWARD_ARCHIVE_CONTENT_CHANGED');
  return JSON.parse(bytes);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [recordFile, keyFile, output] = process.argv.slice(2);
  if (!recordFile || !keyFile || !output) throw Error('Usage: node scripts/history/candidate-forward-archive.mjs DAY_REVIEW PRIVATE_KEY OUTSIDE_CHECKOUT_JSON');
  const target = resolve(await fs.realpath(resolve(output, '..')), output.split(sep).at(-1));
  const child = relative(await fs.realpath(fileURLToPath(new URL('../../', import.meta.url))), target);
  if (child !== '..' && !child.startsWith('..' + sep)) throw Error('CANDIDATE_FORWARD_ARCHIVE_OUTPUT_MUST_BE_PRIVATE');
  const record = JSON.parse(await fs.readFile(recordFile));
  const envelope = checkedForwardArchive(record.forwardArchive, record.market, record.session, record.catalogSha256);
  const restored = openForwardArchive(envelope, await fs.readFile(keyFile));
  await fs.writeFile(target, JSON.stringify(restored, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
