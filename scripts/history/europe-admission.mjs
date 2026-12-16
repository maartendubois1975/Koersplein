import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { approvedCompanyUniverse, validateCompanyCatalog } from './company-register.mjs';
import { tradingCalendars, marketSources, operationalMarketIssues } from './market-definitions.mjs';

export const europeAdmissionPlan = JSON.parse(await fs.readFile(new URL('../../data/europe-admission-plan.json', import.meta.url)));
const contracts = JSON.parse(await fs.readFile(new URL('../../data/company-register-contracts.json', import.meta.url)));
const adapters = new Set(['euronext-tape', 'athens-day-file','baltic-session','bme-close','bse-chart-session','regional-equities','detr-posttrade','mse-statistics','central-day']);
const paths = /^(data|research)\/[a-zA-Z0-9_./-]+\.json$/;

export function candidateCollectionMarkets(plan = europeAdmissionPlan) {
  if (plan.schemaVersion !== 1 || !Array.isArray(plan.markets) ||
      new Set(plan.markets.map(row => row.mic)).size !== plan.markets.length) throw Error('EUROPE_ADMISSION_PLAN_INVALID');
  const scheduled = {};
  for (const row of plan.markets) {
    if (!/^[A-Z0-9]{4}$/.test(row.mic) || !row.name || typeof row.collectEnabled !== 'boolean' ||
        !paths.test(row.inventoryFile) || row.inventoryFile.includes('..') ||
        row.catalogFile && (!paths.test(row.catalogFile) || row.catalogFile.includes('..')) ||
        row.adapter !== null && !adapters.has(row.adapter)) throw Error('EUROPE_ADMISSION_MARKET_INVALID');
    if (row.adapter==='baltic-session' && (!['XTAL','XRIS','XLIT'].includes(row.mic) ||
        row.catalogSource!=='https://nasdaqbaltic.com/statistics/en/shares' ||
        row.daySource!=='https://nasdaqbaltic.com/statistics/en/instrument/{isin}/trading?date={date}'))
      throw Error('BALTIC_SOURCE_MISMATCH');
    if (row.adapter==='bme-close' && (row.mic!=='XMAD' ||
        row.catalogSource!=='https://www.bolsasymercados.es/en/bme-exchange/prices-and-markets/shares/listed-companies.html' ||
        row.daySource!=='https://apiweb.bolsasymercados.es/Market/v1/EQ/HistoricalSharesPrices?isin={isin}&from={yyyymmdd}&to={yyyymmdd}&page=0&pageSize=0')) throw Error('DAY_SOURCE_MISMATCH');
    if (row.adapter==='bse-chart-session' && (row.mic!=='XBUL' ||
        row.catalogSource!=='https://www.bse-sofia.bg/en/listed-instruments/by-sector' ||
        row.daySource!=='https://www.bse-sofia.bg/en/Content/trading-data/trading-on-a-regulated-market/{date}')) throw Error('DAY_SOURCE_MISMATCH');
    if (row.adapter==='regional-equities') {
      const host={XZAG:'zse.hr',XLJU:'ljse.si'}[row.mic];
      const page=row.mic==='XZAG'?'securities':'instruments';
      if (!host || row.catalogSource!=='https://'+host+'/en/'+page+'/26' ||
          row.daySource!=='https://rest.'+host+'/web/Bvt9fe2peQ7pwpyYqODM/price-list/'+row.mic+'/{date}/csv?language=EN')
        throw Error('REGIONAL_SOURCE_MISMATCH');
    }
    if (row.adapter==='detr-posttrade' && (row.mic!=='XETR' ||
        row.catalogSource!=='https://www.cashmarket.deutsche-boerse.com/cash-en/Data-Tech/statistics/listed-companies' ||
        row.daySource!=='https://mfs.deutsche-boerse.com/DETR-posttrade')) throw Error('DETR_SOURCE_MISMATCH');
    if (row.adapter==='mse-statistics' && (row.mic!=='XMAL' ||
        row.catalogSource!=='https://cdn.borzamalta.com.mt/download/Official_list/official_list.pdf' ||
        row.daySource!=='https://cdn.borzamalta.com.mt/download/statistics/trading%20statistics%202026.xls')) throw Error('MSE_SOURCE_MISMATCH');
    if (row.adapter==='central-day') {
      const pair = {
        XSWX: ['https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-202608.csv','https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/{year}/monthly-trade-data-{yyyymm}.csv'],
        XWAR: ['https://www.gpw.pl/spolki','https://www.gpw.pl/archiwum-notowan?fetch=1&type=10&instrument=&date={dd-mm-yyyy}'],
      }[row.mic];
      if (!pair || row.catalogSource!==pair[0] || row.daySource!==pair[1])
        throw Error('CENTRAL_SOURCE_MISMATCH');
    }
    if (!row.collectEnabled) continue;
    if (row.adapter !== 'euronext-tape' || !row.catalogFile || !/^[A-Z]{3}$/.test(row.segment) ||
        !contracts.catalogPreviews[row.mic]) throw Error('EUROPE_COLLECTION_ROUTE_NOT_READY');
    scheduled[row.mic] = { segment: row.segment, catalogFile: row.catalogFile };
  }
  return scheduled;
}
candidateCollectionMarkets();

export async function europeAdmissionReport({ root = '.', plan = europeAdmissionPlan } = {}) {
  const active = candidateCollectionMarkets(plan);
  const approved = await approvedCompanyUniverse();
  const admittedIsins = new Set(approved.flatMap(market => market.shares.map(share => share.isin)));
  const rows = [];
  for (const row of plan.markets) {
    const input = JSON.parse(await fs.readFile(resolve(root, row.inventoryFile)));
    const inventory = input.shares ?? [];
    const contract = contracts.catalogPreviews[row.mic];
    let reviewedCompanies = null, reviewedIdentityIssues = 0, reviewedPrimaryIssues = 0, reviewedBusinessIssues = 0, reviewedOverlap = 0, reviewedListingIssues = 0, reviewedCurrencyIssues = 0, reviewedSymbolIssues = 0, catalogReferenceDate = null, catalogSupplementDate = null;
    if (row.catalogFile) {
      const bytes = await fs.readFile(resolve(root, row.catalogFile));
      const catalog = validateCompanyCatalog(JSON.parse(bytes), contract);
      reviewedCompanies = catalog.shares.length;
      catalogReferenceDate = catalog.referenceDate ?? null;
      catalogSupplementDate = catalog.latestSupplementDate ?? null;
      const issues = operationalMarketIssues(catalog, contract);
      reviewedIdentityIssues = issues.filter(issue => issue.startsWith('INVALID_ADMITTED_LISTING')).length;
      reviewedPrimaryIssues = issues.filter(issue => issue.startsWith('UNVERIFIED_PRIMARY_LISTING')).length;
      reviewedListingIssues = issues.filter(issue => issue.startsWith('UNVERIFIED_CURRENT_LISTING')).length;
      reviewedCurrencyIssues = issues.filter(issue => issue.startsWith('UNVERIFIED_LISTING_CURRENCY')).length;
      reviewedSymbolIssues = issues.filter(issue => issue.startsWith('UNVERIFIED_LISTING_SYMBOL')).length;
      reviewedBusinessIssues = issues.filter(issue => issue.startsWith('UNVERIFIED_OPERATING_COMPANY')).length;
      reviewedOverlap = catalog.shares.filter(share => admittedIsins.has(share.isin)).length;
    }
    let referenceResearch = null;
    if(row.referenceReview) {
      const spec=row.referenceReview;
      if(!paths.test(spec.file) || spec.file.includes('..'))throw Error('EUROPE_REFERENCE_REVIEW_PATH');
      const raw=await fs.readFile(resolve(root,spec.file));
      if(createHash('sha256').update(raw).digest('hex')!==spec.sha256)throw Error('EUROPE_REFERENCE_REVIEW_CHANGED');
      const ref=JSON.parse(raw);
      if(ref.market!==row.mic || ref.scope!=='REFERENCE_IDENTITY_RESEARCH_ONLY' || ref.publicationApproved!==false)throw Error('EUROPE_REFERENCE_REVIEW_SCOPE');
      referenceResearch={sourceDate:ref.sourceDate,status:ref.status,instruments:ref.instruments,
        shareSeries:ref.shares.length,decisions:ref.decisions,admissionBlockers:ref.admissionBlockers};
    }
    const calendar = tradingCalendars.calendars[tradingCalendars.markets[row.mic]];
    const blockers = [];
    let bookReview;
    if (row.bookReview) {
      const {file,sha256}=row.bookReview;
      if (!paths.test(file)||file.includes('..')) throw Error('BOOK_REVIEW_PATH');
      const raw=await fs.readFile(resolve(root,file));
      if (createHash('sha256').update(raw).digest('hex')!==sha256) throw Error('BOOK_REVIEW_CHANGED');
      const report=JSON.parse(raw), market=report.markets[row.mic];
      if (!market||report.scope!=='PINNED_SCREEN_REPLAY'||report.publicationApproved!==false||
          report.modelInput!==false||report.storedPairs!==0||report.admitted!==0||
          market.listings.filter(r=>r.status==='BOUND').length!==market.bound)
        throw Error('BOOK_REVIEW_SCOPE');
      bookReview={bound:market.bound,screened:market.listings.length,sessions:market.sessions};
      blockers.push('DATED_OFFICIAL_PRICES_REQUIRED');
    }
    if (!reviewedCompanies || reviewedIdentityIssues || reviewedPrimaryIssues || reviewedBusinessIssues || reviewedListingIssues || reviewedCurrencyIssues || reviewedSymbolIssues || reviewedOverlap) blockers.push('COMPANY_REVIEW_REQUIRED');
    if (!calendar) blockers.push('SESSION_CALENDAR_REQUIRED');
    else if (!calendar.years[plan.reviewedOn.slice(0,4)]) blockers.push('REVIEW_YEAR_CALENDAR_REQUIRED');
    if (row.adapter==='mse-statistics') blockers.push('DATED_ISIN_CURRENCY_REQUIRED');
    if (row.adapter==='central-day') blockers.push('PRIMARY_LISTING_AND_CLOSE_REVIEW_REQUIRED');
    if (!row.adapter) blockers.push('DAY_SOURCE_ADAPTER_REQUIRED');
    if (row.adapter==='bme-close') blockers.push('OPEN_SOURCE_REQUIRED');
    if (row.adapter==='bse-chart-session') blockers.push('OFFICIAL_CLOSE_REVIEW_REQUIRED');
    if (row.adapter==='detr-posttrade') blockers.push('OFFICIAL_AUCTION_REQUIRED');
    if (!active[row.mic]) blockers.push('AUTOMATIC_COLLECTION_PENDING');
    // Legacy source preflights do not establish public display or archive rights.
    const permissions = Object.values(marketSources.markets[row.mic]?.publication ?? {});
    const publicRights = permissions.some(p => p.free === true && p.publicArchive === true && p.publicDisplay === true && /^https:\/\//.test(p.evidenceUrl ?? ''));
    if (!publicRights) blockers.push('PUBLICATION_RIGHTS_UNVERIFIED');
    rows.push({ mic: row.mic, name: row.name, reviewedCompanies, reviewedIdentityIssues, reviewedPrimaryIssues, reviewedBusinessIssues, reviewedListingIssues, reviewedCurrencyIssues, reviewedSymbolIssues, catalogReferenceDate, catalogSupplementDate, reviewedOverlap, inventoriedInstruments: inventory.length,
      overlapsWithApproved: inventory.filter(share => admittedIsins.has(share.isin)).length,
      duplicateInventoryIsins: inventory.length - new Set(inventory.map(share => share.isin)).size,
      calendarYears: Object.keys(calendar?.years ?? {}), adapter: row.adapter, automaticCollection: Boolean(active[row.mic]),
      publicRights, blockers, referenceResearch, ...(bookReview?{bookReview}:{}), catalogSource: row.catalogSource, daySource: row.daySource });
  }
  return rows;
}
