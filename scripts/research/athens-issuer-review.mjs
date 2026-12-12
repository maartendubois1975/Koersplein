import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { validateCompanyCatalog } from '../history/company-register.mjs';
import { verifyGleifIssuer } from '../history/gleif-issuer-review.mjs';

const contract = JSON.parse(await readFile('data/company-register-contracts.json')).catalogPreviews.XATH;
const directory = 'research/admission/athens/';
const sourceFile = directory + 'gleif-source-responses-2026-12-12.json.gz';
const sourceSha256 = '210715753bde2b76d993d1f006bf01618de7f0a4f96926f82354e827324c5724';
const catalogSha256 = '29636d8ed62357c44c1c80d2ac4fc365ccb83cdf7266c107d0f60256a8939bd6';
const hash = raw => createHash('sha256').update(raw).digest('hex');
const root = 'https://api.gleif.org/api/v1/lei-records';
const direct = isin => root + '?filter%5Bisin%5D=' + isin + '&page%5Bsize%5D=100';
const inverse = lei => root + '/' + lei + '/isins?page%5Bsize%5D=100';
const copy = '2026-12-12T00:00:00Z';

// One frozen, complete GLEIF release. Never infer primary venue from issuer domicile.
export function reviewAthensIssuers(catalog, responses) {
  validateCompanyCatalog(catalog, contract);
  if (catalog.mic !== 'XATH' || catalog.publicationApproved !== false) throw Error('ATHENS_SCOPE');
  const pages = new Map();
  for (const { url, raw, sha256 } of responses) {
    if (pages.has(url) || hash(raw) !== sha256) throw Error('ATHENS_SOURCE_CHANGED');
    const { data, meta, links } = JSON.parse(raw);
    const page = meta.pagination;
    if (meta.goldenCopy.publishDate !== copy || page.currentPage !== 1 || page.lastPage !== 1 ||
        page.total !== data.length || !data.length || links.next) throw Error('ATHENS_INCOMPLETE_COPY');
    const expected = url.replace('page%5Bsize%5D', 'page%5Bnumber%5D=1&page%5Bsize%5D');
    if (links.first !== expected || links.last !== expected) throw Error('ATHENS_RESPONSE_SCOPE');
    pages.set(url, { data, sha256 });
  }
  const used = new Set();
  function take(url) {
    if (!pages.has(url) || used.has(url)) throw Error('ATHENS_MISSING_OR_SHARED_SOURCE');
    used.add(url);
    return pages.get(url);
  }
  const results = catalog.shares.map(share => {
    const { isin, primaryMic, issuerId, symbol, issuerEvidence } = share;
    if (share.mic !== primaryMic || !['XATH', 'ENAX'].includes(primaryMic) ||
        issuerId !== 'ATHEX:' + issuerEvidence.split('/').at(-1)) throw Error('ATHENS_LOCAL_ID');
    const source = take(direct(isin));
    const lei = source.data[0].id;
    const relationshipUrl = inverse(lei);
    const related = take(relationshipUrl);
    const lines = related.data.map(row => {
      if (row.type !== 'isins' || row.attributes.lei !== lei ||
          !/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(row.attributes.isin)) throw Error('ATHENS_WRONG_ISSUER');
      return row.attributes.isin;
    });
    if (new Set(lines).size !== lines.length || !lines.includes(isin)) throw Error('ATHENS_INVERSE_MISMATCH');
    // Recheck every sibling in the forward direction. A sibling may be a bond,
    // a depositary receipt or a different class. Never append its price history.
    const instruments = lines.sort().map(id => {
      const record = id === isin ? source : take(direct(id));
      const decision = verifyGleifIssuer({ isin: id, lei, sourceUrl: direct(id), sourceSha256: record.sha256,
        relationshipUrl, relationshipSha256: related.sha256 }, responses, { asOf: copy });
      if (decision.status !== 'VERIFIED_ISSUER_IDENTITY' || !decision.inverseConfirmed ||
          decision.registrationStatus !== 'ISSUED' || decision.entityCategory !== 'GENERAL' ||
          record.data[0].attributes.entity.jurisdiction !== 'GR' ||
          decision.legalName !== source.data[0].attributes.entity.legalName.name) throw Error('ATHENS_ISSUER_REVIEW');
      return decision;
    });
    const identity = instruments.find(row => row.isin === isin);
    return { symbol, mic: primaryMic, localIssuerId: issuerId, issuerEvidence, ...identity,
      relationshipUrl, relationshipSha256: related.sha256,
      separateInstruments: instruments.filter(row => row.isin !== isin).map(({ isin, sourceSha256 }) => ({ isin, sourceSha256 })),
      nextReview: instruments.length > 1 ? 'DISTINGUISH_INSTRUMENTS_AND_VERIFY_PRIMARY' : 'VERIFY_PRIMARY' };
  });
  if (used.size !== pages.size) throw Error('ATHENS_UNUSED_SOURCE');
  return { schemaVersion: 1, scope: 'ATHENS_ISSUER_IDENTITY_ONLY', publicationApproved: false, scheduleAllowed: false,
    sourceFile, sourceSha256, catalogSha256, goldenCopy: copy, results };
}

export async function replayAthensIssuers() {
  const raw = await readFile(sourceFile);
  const local = await readFile(directory + 'candidate-companies.json');
  if (hash(raw) !== sourceSha256 || hash(local) !== catalogSha256) throw Error('ATHENS_BINDING_CHANGED');
  return reviewAthensIssuers(JSON.parse(local), JSON.parse(gunzipSync(raw)).responses);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await replayAthensIssuers(), null, 2));
}
