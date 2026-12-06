import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
import {parseViennaListingHeader} from './vienna-company-review.mjs';

const hash = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
// Individually reviewed principal-market declarations. A list of exchanges,
// an IPO date, or membership of an index never establishes a primary venue.
const declarations = {
  AT0000652011: {
    mic: 'XWBO', issuer: 'Erste Group Bank AG', symbol: 'EBS',
    sourceUrl: 'https://www.erstegroup.com/en/investors/annualreport2025/capitalmarket',
    identityUrl: 'https://www.erstegroup.com/en/investors/share',
    exchangeUrl: 'https://www.wienerborse.at/en/stock-prime-market/erste-group-bank-ag-AT0000652011/company-profile/',
    excerpt: 'Its main stock exchange is Vienna,', reportPeriodEnd: '2025-12-31',
  },
};
const validTime = value => Number.isFinite(Date.parse(value));

export function projectEuropeanPrimaryDeclaration(source, identity, exchange, share) {
  const spec = declarations[share.isin];
  if (!spec || source.url !== spec.sourceUrl || identity.url !== spec.identityUrl || exchange.url !== spec.exchangeUrl ||
      [source, identity, exchange].some(s => typeof s.raw !== 'string' || hash(s.raw) !== s.sha256 || !validTime(s.retrievedAt))) {
    throw Error('EUROPEAN_PRIMARY_SOURCE');
  }
  const header = parseViennaListingHeader(exchange.raw, share.isin, {allowGerman: true});
  const text = cleanProfile(source.raw), security = cleanProfile(identity.raw);
  if (header.symbol !== spec.symbol || share.symbol !== spec.symbol || share.mic !== spec.mic ||
      !security.includes(share.isin) || !security.includes(spec.issuer) || !text.includes(spec.issuer) ||
      !text.includes(spec.excerpt) || !text.includes('Capital market 2025')) throw Error('EUROPEAN_PRIMARY_FACTS');
  const proof = {
    scope: 'EXPLICIT_PERIOD_ISSUER_PRINCIPAL_MARKET', mic: spec.mic, isin: share.isin,
    symbol: share.symbol, issuerId: share.issuerId, issuerLegalName: spec.issuer,
    sourceUrl: source.url, sourceSha256: source.sha256, retrievedAt: source.retrievedAt,
    identityUrl: identity.url, identitySha256: identity.sha256, identityRetrievedAt: identity.retrievedAt,
    exchangeUrl: exchange.url, exchangeSha256: exchange.sha256, exchangeRetrievedAt: exchange.retrievedAt,
    excerpt: spec.excerpt, reportPeriodEnd: spec.reportPeriodEnd,
    identityBinding: 'EXACT_ISSUER_ORDINARY_SHARE_AND_EXCHANGE_ISIN_SYMBOL',
    currentTradingVerified: false, publicationRightsVerified: false,
  };
  return {...proof, metadataSha256: hash(proof)};
}

export function applyEuropeanPrimaryDeclarations(catalog, report) {
  if (report.scope !== 'REVIEWED_EUROPEAN_PRIMARY_DECLARATIONS' || report.publicationApproved !== false ||
      report.mic !== catalog.mic || !validTime(report.reviewedAt) || !Array.isArray(report.results) ||
      new Set(report.results.map(p => p.isin)).size !== report.results.length) throw Error('EUROPEAN_PRIMARY_REPORT');
  const shares = catalog.shares.map(s => ({...s}));
  for (const proof of report.results) {
    const spec = declarations[proof.isin], share = shares.find(s => s.isin === proof.isin);
    const {metadataSha256, ...fields} = proof;
    if (!spec || !share || proof.scope !== 'EXPLICIT_PERIOD_ISSUER_PRINCIPAL_MARKET' ||
        proof.mic !== catalog.mic || proof.mic !== spec.mic || proof.symbol !== share.symbol || proof.symbol !== spec.symbol ||
        proof.issuerId !== share.issuerId || proof.issuerLegalName !== spec.issuer ||
        proof.sourceUrl !== spec.sourceUrl || proof.identityUrl !== spec.identityUrl || proof.exchangeUrl !== spec.exchangeUrl ||
        proof.excerpt !== spec.excerpt || proof.reportPeriodEnd !== spec.reportPeriodEnd ||
        proof.identityBinding !== 'EXACT_ISSUER_ORDINARY_SHARE_AND_EXCHANGE_ISIN_SYMBOL' ||
        metadataSha256 !== hash(fields) ||
        ![proof.sourceSha256, proof.identitySha256, proof.exchangeSha256].every(s => /^[a-f0-9]{64}$/.test(s ?? '')) ||
        ![proof.retrievedAt, proof.identityRetrievedAt, proof.exchangeRetrievedAt].every(t => validTime(t) && Date.parse(t) <= Date.parse(report.reviewedAt)) ||
        proof.reportPeriodEnd > proof.retrievedAt.slice(0, 10) || proof.currentTradingVerified !== false || proof.publicationRightsVerified !== false) {
      throw Error('EUROPEAN_PRIMARY_REVIEW_CHANGED');
    }
    share.primaryListingStatus = 'VERIFIED_PRIMARY';
    share.primaryListingEvidence = proof.sourceUrl;
    share.primaryListingDocumentSha256 = metadataSha256;
    share.primaryListingDeclarationPeriodEnd = proof.reportPeriodEnd;
  }
  return {...catalog, shares};
}
