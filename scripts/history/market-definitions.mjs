import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL('../../data/' + name, import.meta.url), 'utf8').then(JSON.parse);
export const [tradingCalendars, marketSources] = await Promise.all([
  read('trading-calendars.json'), read('market-source-registry.json'),
]);
export const parentMic = mic => tradingCalendars.segments[mic] || mic;
export const establishedMarkets = new Set(['XAMS', 'XBRU', 'XPAR', 'XDUB', 'XLIS']);

export function operationalMarketIssues(catalog, contract, { sources = marketSources, calendars = tradingCalendars } = {}) {
  const { mic, shares } = catalog;
  if (establishedMarkets.has(mic)) return [];
  const issues = [];
  const rights = sources.markets[mic];
  const calendar = calendars.calendars[calendars.markets[mic]];
  const clock = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
  const exchange = contract.navigation;
  if (!exchange || !/^[a-z0-9-]+$/.test(exchange.code || '') || !exchange.name || !exchange.country ||
      !/^[A-Z]{3}$/.test(exchange.currency || '') || !calendar?.timezone || !clock.test(calendar.finalizedAfter) ||
      !Object.keys(calendar.years || {}).length) issues.push('INCOMPLETE_MARKET_DEFINITION ' + mic);
  try { if (calendar?.timezone) new Intl.DateTimeFormat('en', { timeZone: calendar.timezone }).format(); }
  catch { issues.push('INVALID_MARKET_TIMEZONE ' + mic); }
  const activeRoles = ['PRIMARY', 'FALLBACK', 'DISCOVERY_FALLBACK'];
  const daily = rights?.dailySources || [], history = rights?.historySources || [];
  if (rights?.status !== 'APPROVED' || daily.filter(row => row.role === 'PRIMARY').length !== 1 ||
      history.filter(row => row.role === 'PRIMARY').length !== 1) issues.push('INCOMPLETE_OPERATIONAL_SOURCE_ROUTES ' + mic);
  const dailyIds = daily.filter(row => activeRoles.includes(row.role)).map(row => row.provider);
  if (rights?.officialDailyProvider && !dailyIds.includes(rights?.officialDailyProvider)) {
    issues.push('UNAPPROVED_OFFICIAL_DAILY_PROVIDER ' + mic);
  }
  for (const id of new Set([...daily, ...history].filter(row => activeRoles.includes(row.role)).map(row => row.provider))) {
    const permission = rights?.publication?.[id];
    if (permission?.free !== true || permission.publicArchive !== true || permission.publicDisplay !== true ||
        !/^https:\/\//.test(permission.evidenceUrl || '')) issues.push('UNVERIFIED_PUBLICATION_RIGHTS ' + mic + ' ' + id);
  }
  const issuerIds = new Set();
  for (const share of shares) {
    const listing = share.primaryMic || share.mic || mic;
    if ((calendars.segments[listing] || listing) !== mic || !/^[A-Z]{3}$/.test(share.currency || exchange?.currency) ||
        !share.issuerId || issuerIds.has(share.issuerId)) issues.push('INVALID_ADMITTED_LISTING ' + share.isin);
    issuerIds.add(share.issuerId);
    if (share.currentListingStatus && (share.currentListingStatus !== 'VERIFIED_ACTIVE' ||
        !/^https:\/\//.test(share.currentListingEvidence ?? ''))) issues.push('UNVERIFIED_CURRENT_LISTING ' + share.isin);
    if (share.currencyStatus && (share.currencyStatus !== 'VERIFIED_CURRENCY' ||
        !/^https:\/\//.test(share.currencyEvidence ?? ''))) issues.push('UNVERIFIED_LISTING_CURRENCY ' + share.isin);
    if (share.symbolStatus && (share.symbolStatus !== 'VERIFIED_SYMBOL' ||
        !/^https:\/\//.test(share.symbolEvidence ?? ''))) issues.push('UNVERIFIED_LISTING_SYMBOL ' + share.isin);
    // Candidate legal-entity identity is separate from primary-listing and
    // operating-business evidence. Explicit research flags cannot activate a feed.
    if (share.primaryListingStatus && (share.primaryListingStatus !== 'VERIFIED_PRIMARY' ||
        !/^https:\/\//.test(share.primaryListingEvidence ?? ''))) issues.push('UNVERIFIED_PRIMARY_LISTING ' + share.isin);
    if (share.operatingCompanyStatus && (share.operatingCompanyStatus !== 'VERIFIED_OPERATING' ||
        !/^https:\/\//.test(share.operatingCompanyEvidence ?? ''))) issues.push('UNVERIFIED_OPERATING_COMPANY ' + share.isin);
  }
  return issues;
}

export function assertOperationalMarket(catalog, contract, options) {
  const issues = operationalMarketIssues(catalog, contract, options);
  if (issues.length) throw Error(issues[0]);
}
