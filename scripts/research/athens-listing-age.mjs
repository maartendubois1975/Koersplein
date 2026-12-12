import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { replayAthensIssuers } from './athens-issuer-review.mjs';

const hash = raw => createHash('sha256').update(raw).digest('hex');
const clean = value => value.replace(/<[^>]+>/g, ' ').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
const day = value => {
  const date = value.replaceAll('.', '-');
  if (!validSessionDate(date)) throw Error('ATHENS_INVALID_DATE');
  return date;
};

// Only retain public issuer metadata. Never store contact, ownership or price fields.
export function projectListing(issuer, profile, instruments) {
  const { localIssuerId, issuerEvidence, isin, symbol, mic, lei } = issuer;
  const url = 'https://athens.euronext.com/en/market-data/issuers/' + localIssuerId.split(':')[1];
  if (issuerEvidence !== url || !issuer.inverseConfirmed || !['XATH', 'ENAX'].includes(mic)) throw Error('ATHENS_IDENTITY');
  const sources = [profile, instruments].map(({ raw, observedAt }, index) => {
    const sourceUrl = url + (index ? '/related-instruments' : '');
    if (raw.match(/<link rel="canonical" href="([^"]+)"/)?.[1] !== sourceUrl ||
        !Number.isFinite(Date.parse(observedAt)) || Date.parse(observedAt) > Date.now() ||
        Date.parse(observedAt) < Date.parse(issuer.goldenCopy)) throw Error('ATHENS_SOURCE');
    return { sourceUrl, observedAt, sha256: hash(raw) };
  });
  const rows = [...instruments.raw.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(m => m[1]);
  const stocks = rows.filter(r => /class="field--product mobile-hidden">\s*Stock\s*<\/td>/.test(r));
  const links = stocks.map(r => r.match(/href="\/en\/market-data\/instruments\/stocks\/([^"]+)">([^<]+)<\/a>/));
  if (links.some(m => !m || m[1] !== m[2]) || links.filter(m => m[1] === symbol).length !== 1) {
    throw Error('ATHENS_STOCK_LINK ' + symbol);
  }
  const fields = [...profile.raw.matchAll(/<th>([^<]+)<\/th><td>([\s\S]*?)<\/td>/g)];
  function field(key) {
    const matches = fields.filter(m => m[1] === key);
    if (matches.length !== 1) throw Error('ATHENS_FIELD ' + key);
    return clean(matches[0][2]);
  }
  const year = field('Year of Establishment');
  const listed = day(field('Date of Listing'));
  const segment = field('Market Segment').match(/^(MAIN MARKET|EN\.A\. Growth) \((\d{4}\.\d{2}\.\d{2})\)$/);
  if (!segment || segment[1] !== (mic === 'XATH' ? 'MAIN MARKET' : 'EN.A. Growth')) throw Error('ATHENS_SEGMENT ' + symbol);
  const segmentSince = day(segment[2]);
  const observed = profile.observedAt.slice(0, 10);
  if ((year !== '-' && !/^\d{4}$/.test(year)) || +year > +observed.slice(0, 4) || listed > observed || segmentSince > observed) {
    throw Error('ATHENS_DATES ' + symbol);
  }
  return { symbol, isin, mic, localIssuerId, lei, establishedYear: year === '-' ? null : +year, issuerListingDate: listed,
    segmentSince, sector: field('Sector / Sub-sector'), stockLinks: links.map(m => m[1]).sort(),
    chronologyReview: year === '-' || +year > +listed.slice(0, 4) || segmentSince < listed,
    sources, primaryVerified: false, firstTradeVerified: false };
}

export function firstYearReview(rows, asOf) {
  if (!validSessionDate(asOf)) throw Error('ATHENS_CUTOFF');
  return rows.filter(r => r.sources.every(s => s.observedAt.slice(0, 10) <= asOf) &&
    r.issuerListingDate <= asOf && asOf < String(+r.issuerListingDate.slice(0, 4) + 1) + r.issuerListingDate.slice(4))
    .map(r => r.symbol);
}

// End-of-day inventory only. These observations cannot establish earlier model inputs.
export function sectorComparisons(rows, asOf) {
  const candidates = firstYearReview(rows, asOf);
  return rows.filter(r => candidates.includes(r.symbol)).map(subject => {
    const cutoff = String(+subject.issuerListingDate.slice(0, 4) - 5) + subject.issuerListingDate.slice(4);
    const peers = rows.filter(p => p.lei !== subject.lei && !p.chronologyReview &&
      p.sector === subject.sector && p.sector.includes(' / ') && p.issuerListingDate <= cutoff &&
      p.sources.every(s => s.observedAt.slice(0, 10) <= asOf));
    return { symbol: subject.symbol, peers: peers.map(p => ({ isin: p.isin, mic: p.mic, symbol: p.symbol })) };
  });
}

export async function collectProfiles(profileDir, instrumentDir) {
  const { results } = await replayAthensIssuers();
  const read = async file => ({ raw: await readFile(file, 'utf8'), observedAt: (await stat(file)).mtime.toISOString() });
  const rows = [];
  for (const issuer of results) {
    rows.push(projectListing(issuer, await read(join(profileDir, issuer.symbol)), await read(join(instrumentDir, issuer.symbol))));
  }
  const asOf = rows.flatMap(r => r.sources.map(s => s.observedAt.slice(0, 10))).sort().at(-1);
  return { scope: 'ATHENS_ISSUER_LISTING_RESEARCH', asOf, publicationApproved: false, modelInput: false,
    firstYearCandidates: firstYearReview(rows, asOf), sectorComparisons: sectorComparisons(rows, asOf), rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await collectProfiles(...process.argv.slice(2)), null, 2));
}
