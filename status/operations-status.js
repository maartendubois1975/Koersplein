import {historyAvailabilityText} from '../daily-session-view.mjs';

const element = id => document.getElementById(id);
const number = new Intl.NumberFormat('nl-NL');
const percent = new Intl.NumberFormat('nl-NL', { style: 'percent', maximumFractionDigits: 2 });
const show = value => value == null ? '—' : typeof value === 'number' ? number.format(value) : value;
const returnPct = value => value == null ? '—' : percent.format(value);
const sessionCount = (market, status) => market.counts ? market.counts[status] ?? 0 : null;

function table(target, headings, rows) {
  const result = document.createElement('table');
  const header = result.createTHead().insertRow();
  for (const label of headings) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    header.append(cell);
  }
  const body = result.createTBody(), fragment = document.createDocumentFragment();
  for (const values of rows) {
    const row = document.createElement('tr');
    for (const value of values) {
      const cell = row.insertCell();
      if (value instanceof HTMLElement) cell.append(value);
      else cell.textContent = show(value);
    }
    fragment.append(row);
  }
  body.append(fragment);
  target.replaceChildren(result);
}

function expandable(summaryText, values) {
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = summaryText;
  const list = document.createElement('ul');
  for (const value of values) {
    const item = document.createElement('li');
    item.textContent = value;
    list.append(item);
  }
  details.append(summary, list);
  return details;
}

function showMarket(market) {
  const fallback = value => value == null ? 'onbekend' : show(value);
  element('market-info').replaceChildren(expandable('Bronnen en archiefcontrole', [
    'Geconfigureerde koersroutes · ' + market.sources.join(', '),
    'Gebruikt in opgeslagen sessie · ' + (market.observedSources?.join(', ') || 'onbekend'),
    'Geregistreerde bronfouten · ' + fallback(market.sourceErrors?.length),
    'Vastgelegde archiefconflicten · ' + fallback(market.archiveConflicts?.length),
    'Archief- en leesfouten in deze build · ' + show(market.readErrors.length),
    'Unieke complete OHLCV-dagen · ' + show(market.history.completeUniqueDays),
    'Door opgeslagen dagsessies bevestigd · ' + show(market.history.confirmedArchiveDays),
    'Afzonderlijk beoordeelde bronkeuzes · ' + show(market.history.reviewedSourceDays),
    'Nog ontbrekende sessies binnen beoordeelde periode · ' + show(market.history.missingSessions),
    'Noteringsstart niet bewezen · ' + show(market.history.unknownStartCompanies) + ' ondernemingen',
    ...(market.historyRecovery?.networkSources ?? []).map(row => 'Nieuwe historische aanvulling via ' + row.provider + ' · ' +
      (row.newPublicArchiveAllowed ? 'expliciete gratis archiefrechten vastgelegd' : 'gratis herpublicatierechten nog niet vastgelegd')),
    ...(market.recovery ? ['Gericht herstel voor opgeslagen sessie · ' + market.recovery.retried + ' opnieuw geprobeerd · ' +
      market.recovery.recovered + ' hersteld · ' + market.recovery.remainingUnverified + ' onbevestigd',
      ...market.recovery.results.map(row => row.isin + ' · ' + row.status + (row.finalError ? ' · ' + row.finalError : ''))]
      : ['Gericht dagelijks herstel · nog geen opgeslagen uitvoering']),
    ...(market.sourceErrors ?? []).map(row => row.isin + ' · ' + row.reason),
    ...(market.archiveConflicts ?? []).map(row => row.isin + ' · ' + row.date + ' · ' + row.code),
    ...market.readErrors.map(row => [row.date, row.reason].filter(Boolean).join(' · ')),
  ]));
  function dates(label, values) {
    return values.length ? expandable(label + ' · ' + values.length, values) : 0;
  }
  function evidence(row) {
    const values = [row.archive, row.legacy].filter(Boolean).map(source =>
      [source.source, source.priceBasis, source.completenessVerified ? 'Volledigheid bewezen' : 'Volledigheid onbevestigd',
       source.incompleteBars ? source.incompleteBars + ' onvolledige records' : null].filter(Boolean).join(' · '));
    const checked = historyAvailabilityText(row.availability);
    if (checked) values.push(checked);
    values.push(...row.issues.map(issue => issue.kind + ' · ' + issue.reason));
    if (row.coverage) values.push('Bronkwaliteit · ' + row.coverage.quality,
      'Bevestigd in dagarchief · ' + row.coverage.confirmedArchiveDays,
      'Getoetste kalenderperiode · ' + (row.coverage.calendarWindowStart ?? 'onbekend') + ' t/m ' +
        (row.coverage.calendarWindowEnd ?? 'onbekend'),
      'Complete dagen buiten getoetste kalenderperiode · ' + row.coverage.beforeCalendarDays,
      'Bronbeoordeling niet volledig naspeelbaar in deze build · ' + row.coverage.sourceReviewUnavailable.length,
      ...row.coverage.sourceConflicts.map(item => item.date + ' · ' + item.reason),
      ...row.coverage.statusConflicts.map(item => item.date + ' · ' + item.reason));
    if (row.retainedReview) values.push('Bestaande centrale bron beoordeeld · ' + row.retainedReview.status,
      'Complete handelsregels in bewaarde bron · ' + show(row.retainedReview.completeOhlcv),
      'Referentie- of onvolledige regels uitgesloten · ' + show(row.retainedReview.excludedRows));
    return values.length ? expandable('Herkomst', values) : '—';
  }
  table(element('companies'), [
    'Onderneming', 'ISIN', 'Eerste koers', 'Laatste koers', 'Unieke complete dagen', 'Bevestigde dagarchiefdagen', 'Conflictdagen',
    'Periode vanaf', 'Geen handel', 'Onbevestigd', 'Ontbrekend', 'Bronkwaliteit',
  ], market.companies.map(row => [
    row.name + ' · ' + row.symbol, row.isin, row.coverage?.firstCompleteDate, row.coverage?.lastCompleteDate,
    row.coverage?.completeUniqueDays, row.coverage?.confirmedArchiveDays,
    row.coverage ? row.coverage.sourceConflicts.length + row.coverage.statusConflicts.length : null, row.gapWindowStart,
    row.gapWindowStart ? dates('Geen handel', row.noTrades) : null,
    row.gapWindowStart ? dates('Onbevestigd', row.unverified) : null,
    row.gapWindowStart ? dates('Ontbrekend', row.missing) : null, evidence(row),
  ]));
}

function showPredictions(scores, markets, records = []) {
  if (!scores) return;
  element('predictions').hidden = false;
  element('prediction-counts').textContent = show(scores.predictions) + ' vooraf vastgelegde voorspellingen · ' +
    show(scores.closed) + ' afgerond · ' + show(scores.unsealedRecords) + ' oudere of onbevestigde records';
  const names = new Map(markets.map(market => [market.mic, market.name]));
  const checked = markets.filter(market => market.forecastReadiness);
  if (checked.length) {
    table(element('forecast-readiness'), [
      'Beurs', 'Getoetste sessie', 'Direct bruikbaar', 'Herkomst onbevestigd',
      'Overige blokkades', 'Technisch bruikbaar vóór herkomstcontrole',
    ], checked.map(market => {
      const { session, counts, unverifiedWindows } = market.forecastReadiness;
      const ready = counts.READY ?? 0, provenance = counts.PROVENANCE_UNVERIFIED ?? 0;
      return [market.name, session, ready, provenance, market.approvedCompanies - ready - provenance,
        unverifiedWindows.READY ?? 0];
    }));
  }
  const groups = [['Totaal', scores],
    ...Object.entries(scores.byMarket).map(([key, data]) => [names.get(key) || key, data]),
    ...Object.entries(scores.bySignal).map(([key, data]) => ['Signaal · ' + key, data]),
    ...Object.entries(scores.byHorizon).map(([key, data]) => [key + ' maanden', data])];
  table(element('scores'), [
    'Groep', 'Voorspellingen', 'Afgerond', 'Doel gehaald', 'Gem. rendement', 'Gem. verlies',
    'Benchmarkmetingen', 'Gem. benchmark', 'Gem. verschil',
  ], groups.map(([label, score]) => [
    label, score.predictions, score.closed, returnPct(score.hitRate == null ? null : score.hitRate / 100),
    returnPct(score.averageReturn), returnPct(score.averageLoss), score.benchmarkComparisons,
    returnPct(score.averageBenchmarkReturn), returnPct(score.averageExcessReturn),
  ]));
  table(element('prediction-records'), [
    'Onderneming', 'Beurs', 'Vastgelegd op', 'Referentiedag', 'Referentiekoers',
    'Periode', 'Doel', 'Status', 'Laatste evaluatiedag', 'Prijsrendement', 'Benchmarkleden', 'Controle',
  ], records.map(row => [row.name || row.isin, names.get(row.market) || row.market,
    row.createdAt, row.referenceDate, row.referenceClose == null ? null : row.referenceClose + ' ' + row.currency,
    row.horizonMonths + ' maanden', row.targetPct == null ? null : row.targetPct + '%', row.status,
    row.latestDate, row.evaluationError ? null : returnPct(row.currentReturn), row.benchmarkMembers,
    expandable('Verzegeling', ['SHA-256 · ' + row.recordHash, ...(row.evaluationError ? [row.evaluationError] : [])]),
  ]));
}

async function start() {
  const response = await fetch('../data/operations-status.json', { cache: 'no-cache' });
  if (!response.ok) throw Error('Statusbestand ontbreekt');
  const report = await response.json();
  const generatedAt = new Intl.DateTimeFormat('nl-NL', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Amsterdam',
  }).format(new Date(report.generatedAt));
  element('build').textContent = 'Gebouwd op ' + generatedAt +
    ' · Commit ' + (report.commit?.slice(0, 12) ?? 'onbekend') +
    ' · Historietests ' + (report.buildCheck === 'HISTORY_TEST_PASSED' ? 'geslaagd' : 'onbekend');
  const recent = report.markets.filter(market => market.recentSessions);
  table(element('recent-sessions'), ['Beurs', 'Periode', 'Dagarchieven', 'Dagen met open/slot', 'Open/slotparen', 'Daarvan referenties', 'Daarvan berekend', 'Open regels'], recent.map(market => {
    const r = market.recentSessions;
    return [market.name, r.from + ' – ' + r.through, r.archivedSessions + '/' + r.targetSessions,
      r.completeSessions + '/' + r.targetSessions, r.completePairs + '/' + r.applicablePairs, r.referencePairs, r.calculatedPairs??0, r.repairs.length];
  }));
  const repairLabels = { SESSION_ARCHIVE_MISSING: 'Dagarchief ontbreekt', OPENING_EVIDENCE_REQUIRED: 'Opening nog bewijzen', SESSION_PRICE_EVIDENCE_REQUIRED: 'Dagkoersen nog bewijzen' };
  element('recent-repairs').replaceChildren(...recent.map(market => expandable(market.name + ' · ' + market.recentSessions.repairs.length + ' open regels',
    [...market.recentSessions.repairs.map(row => row.date + ' · ' + row.name + ' · ' + row.symbol + ' · ' + (repairLabels[row.reason] || row.reason)),...(market.recentSessions.calculatedRows??[]).map(row=>row.date+' · '+row.name+' · '+row.symbol+' · '+row.label)])));
  const recovery = report.historyRecovery;
  if (recovery) element('history-recovery').replaceChildren(expandable('Uitgevoerd historieherstel · ' +
    show(recovery.confirmedRestoredBars) + ' echte koersdagen · ' + recovery.status,
    ['Uitgevoerd op · ' + recovery.performedAt, 'Controleplan SHA-256 · ' + recovery.planHash,
      ...Object.entries(recovery.byMarket ?? {}).map(([mic, count]) => mic + ' · ' + show(count) + ' aangevulde dagen'),
      'Nieuwe bronverzoeken · ' + show(recovery.networkRequests),
      'Bestaande koersregels en sessiebestanden behouden · ' + (recovery.existingEvidencePreserved ? 'ja' : 'onbevestigd')]));
  if (report.archiveWriter) element('archive-writer').textContent = 'Archiefschrijflock waargenomen bij build · gestart op ' + report.archiveWriter.startedAt;
  const retained = report.retainedHistoryReview;
  if (retained) element('retained-review').replaceChildren(expandable('Bewaarde historie hersteld · ' +
    show(retained.restoredCompanies) + ' ondernemingen · ' + show(retained.restoredBars) + ' handelsregels',
    ['Uitgevoerd op · ' + retained.performedAt, 'Alleen bestaande centrale opslag; geen nieuwe bronrechten aangenomen',
      ...retained.companies.filter(row => row.status !== 'RESTORED_RETAINED_TRADES').map(row => row.name + ' · ' + row.status)]));
  const sessions = report.sessionEvidenceReview;
  if (sessions) element('session-review').replaceChildren(expandable('Oudere sessies opnieuw beoordeeld · ' +
    show(sessions.reviewedSessions) + ' bevestigd zonder handel',
    ['Beoordeeld op · ' + sessions.performedAt, 'Eerder onbevestigd bewijs behouden; geen koersen toegevoegd',
      'Achteraf bevestigd met later bronbewijs; geen vooraf bekende informatie voor historische voorspellingen',
      ...Object.entries(sessions.byMarket ?? {}).map(([mic, count]) => mic + ' · ' + count)]));
  if (report.europeAdmission?.length) {
    const labels = {
      COMPANY_REVIEW_REQUIRED: 'Bedrijfsselectie beoordelen',
      SESSION_CALENDAR_REQUIRED: 'Handelskalender aansluiten',
      DAY_SOURCE_ADAPTER_REQUIRED: 'Dagbron aansluiten',
      AUTOMATIC_COLLECTION_PENDING: 'Automatische verzameling voorbereiden',
      PUBLICATION_RIGHTS_UNVERIFIED: 'Publicatierechten vaststellen',
    };
    table(element('europe-admission'), [
      'Beurs', 'Geïnventariseerde instrumenten', 'Beoordeelde bedrijven', 'Overlap met actieve registers',
      'Registerbron per', 'Kalenderjaren', 'Dagverwerking', 'Nieuwe bronmeting', 'Open bedrijfscontroles', 'Open aansluitwerk',
    ], report.europeAdmission.map(row => [
      row.name, row.inventoriedInstruments, row.reviewedCompanies, row.overlapsWithApproved, row.catalogReferenceDate ? row.catalogReferenceDate + (row.catalogSupplementDate ? ' · aangevuld ' + row.catalogSupplementDate : '') : null,
      row.calendarYears.length ? row.calendarYears[0] + '–' + row.calendarYears.at(-1) : 'Open',
      row.automaticCollection ? 'Dagelijks' : row.adapter ? 'Bestandsverwerking gereed' : 'In voorbereiding',
      row.referenceResearch ? row.referenceResearch.shareSeries + ' aandelenreeksen · bron ' + row.referenceResearch.sourceDate +
        (row.referenceResearch.status === 'FUTURE_DATED_REFERENCE_ONLY' ? ' · toekomstige bronversie' : '') + ' · hoofdnoteringen nog toetsen' : null,
      row.reviewedCompanies == null ? null : 'Uitgever ' + row.reviewedIdentityIssues + ' · hoofdnotering ' + row.reviewedPrimaryIssues + ' · activiteit ' + row.reviewedBusinessIssues + ' · actuele notering ' + row.reviewedListingIssues + ' · valuta ' + row.reviewedCurrencyIssues + ' · ticker ' + (row.reviewedSymbolIssues ?? 0),
      row.blockers.map(code => labels[code] || code).join(' · '),
    ]));
  }
  if (report.previews.length) {
    const previews = element('previews');
    previews.hidden = false;
    const labels = {
      UNVERIFIED_CURRENT_LISTING: 'Actuele notering nog bewijzen',
      UNVERIFIED_LISTING_CURRENCY: 'Noteringsvaluta nog bewijzen',
      UNVERIFIED_LISTING_SYMBOL: 'Beursticker nog bewijzen',
      UNVERIFIED_PRIMARY_LISTING: 'Hoofdnotering nog bewijzen',
      UNVERIFIED_OPERATING_COMPANY: 'Operationele activiteit nog bewijzen',
      INCOMPLETE_MARKET_DEFINITION: 'Operationele beursconfiguratie ontbreekt',
      INCOMPLETE_OPERATIONAL_SOURCE_ROUTES: 'Dag- of historische bronroute nog niet toegelaten',
      UNVERIFIED_PUBLICATION_RIGHTS: 'Herpublicatierechten niet bewezen',
      INVALID_ADMITTED_LISTING: 'Uitgeveridentiteit of noteringsvelden nog niet operationeel toegelaten',
      CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED: 'Opening en slot bevestigd, volume nog onbevestigd',
      CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED: 'Koers- of volumeverschil vraagt broncontrole',
      CANDIDATE_LISTING_RETIRED: 'Notering beëindigd',
      CANDIDATE_ZERO_VOLUME_NEEDS_DATED_TRADE_PROOF: 'Nul volume, gedateerd handelsbewijs ontbreekt',
      CATALOG_UNAVAILABLE: 'Catalogus niet beschikbaar',
      CATALOG_IDENTITY_MISMATCH: 'Catalogus wijkt af van de vastgelegde selectie',
    };
    previews.replaceChildren(...report.previews.map(row => expandable(
      row.mic + ' · ' + show(row.companies) + ' bedrijven in catalogus · ' +
      (row.operational ? 'Technische toelatingscontrole geslaagd' : 'Koerspublicatie in voorbereiding'),
      [...(row.recentSessions ? [
        'Historie ' + row.recentSessions.from + ' t/m ' + row.recentSessions.through + ' · ' + row.recentSessions.archivedSessions + '/' + row.recentSessions.targetSessions + ' beursdagen opgeslagen',
        row.recentSessions.completePairs + '/' + row.recentSessions.applicablePairs + ' openings- en slotparen · ' + row.recentSessions.completeSessions + '/' + row.recentSessions.targetSessions + ' dagen volledig',
        row.recentSessions.referencePairs + ' paren met expliciete referentieopening; afzonderlijk van uitgevoerde openingen',
        ...(row.recentSessions.volumeReviews ?? []).map(item=>item.date + ' · ' + item.symbol + ' · opening en slot bevestigd; volume nog onbevestigd'),
        ...row.recentSessions.repairs.map(item=>item.date + ' · ' + item.symbol + ' · openings- of slotbewijs nog onvolledig'),
        'Onderzoeksarchief; openbare koerspublicatie wacht op toelating en bronrechten',
      ] : []), ...(row.recentSessionError ? ['Historiedekking vraagt broncontrole · ' + row.recentSessionError] : []), ...(row.dailyArchive ? [
        'Dagarchief ' + row.dailyArchive.session + ' · ' +
        (row.dailyArchive.archiveValidated ? 'versleuteld opgeslagen' :
          row.dailyArchive.status === 'MISSING' ? 'ontbreekt' : 'controle vereist'),
        ...(row.dailyArchive.counts ? [show(row.dailyArchive.counts.TRADED) + ' verhandeld · ' +
          show(row.dailyArchive.counts.NO_TRADES) + ' geen handel · ' +
          show(row.dailyArchive.counts.SESSION_UNVERIFIED) + ' onbevestigd'] : []),
        ...(row.dailyArchive.additionalConfirmedPrices?.length ? [
          row.dailyArchive.additionalConfirmedPrices.length + ' aanvullende openings- en slotparen bevestigd, volume nog onbevestigd',
        ] : []),
        ...row.dailyArchive.unresolved?.map(item => item.symbol + ' · ' +
          (row.dailyArchive.additionalConfirmedPrices?.some(price => price.isin === item.isin)
            ? labels.CANDIDATE_VOLUME_UNVERIFIED_PRICE_CONFIRMED : labels[item.reasonCode] || item.reasonCode)) ?? [],
        ...(row.dailyArchive.reason ? [row.dailyArchive.reason] : []),
        ...(row.dailyArchive.priceReviewError ? ['Aanvullende prijscontrole ongeldig · ' + row.dailyArchive.priceReviewError] : []),
      ] : []), ...Object.entries(row.admissionBlockers || {}).map(([code, count]) => (labels[code] || code) + ' · ' + show(count)),
        ...(row.sourceReview ? ['Bronproef ' + row.sourceReview.session + ' · ' + show(row.sourceReview.observed) +
          ' verhandelde ondernemingen · ' + show(row.sourceReview.lastTradeMatches) + ' laatste prijzen bevestigd · ' +
          show(row.sourceReview.volumeMatches) + ' volumes bevestigd · ' + show(row.sourceReview.referenceCloseDifferences) +
          ' expliciete slotreferenties verschillend van laatste transactie',
          ...(Number.isFinite(row.sourceReview.noTradeConfirmed) ? [show(row.sourceReview.noTradeConfirmed) +
            ' bevestigde dagen zonder handel · ' + show(row.sourceReview.unconfirmed) + ' onbevestigd · ' +
            show(row.sourceReview.issuerIdentities) + ' bevestigde uitgeveridentiteiten'] : [])] : []),
        ...(row.sourceReview?.admissionWindow?.sessions ?? []).map(session => 'Toelatingsproef ' +
          session.session + ' · ' + show(session.traded) + ' verhandeld · ' + show(session.noTrade) +
          ' geen handel · ' + show(session.unverified) + ' onbevestigd'),
        ...(row.sourceReview?.retainedHistory ? ['Bestaande historie · ' + show(row.sourceReview.retainedHistory.withCompleteObservations) + '/' + show(row.sourceReview.retainedHistory.companies) + ' bedrijven · ' + show(row.sourceReview.retainedHistory.completeDays) + ' volledige koersdagen. Dekking vanaf eerste notering nog niet bewezen.'] : []),
        ...(row.sourceReview?.listingHistoryReview ? ['Aanvullende bronhistorie · ' + show(row.sourceReview.listingHistoryReview.companies) + ' huidige noteringen · ' + show(row.sourceReview.listingHistoryReview.completeDays) + ' koersdagen · ' + show(row.sourceReview.listingHistoryReview.currentWindowsCovered) + ' huidige noteringsvensters gedekt · ' + show(row.sourceReview.listingHistoryReview.missingSessions) + ' beursdagen nog onbevestigd. Voorgangerhistorie blijft afzonderlijk te onderzoeken.'] : []),
        ...(row.sourceReviewError ? ['Bronproef niet bruikbaar · ' + row.sourceReviewError] : []),
      ],
    )));
  }
  table(element('markets'), [
    'Beurs', 'Bedrijven', 'Afgesloten sessie bij build', 'Gearchiveerd', 'Getoond in build', 'Gegevensstatus',
    'Verhandeld', 'Geen handel', 'Onbevestigd', 'Bedrijven met historie', 'Unieke OHLCV-dagen',
    'Bevestigd in dagarchief', 'Ontbrekende sessies', 'Bronconflictdagen', 'Bronfouten', 'Archiefconflicten',
  ], report.markets.map(market => [
    market.name, market.approvedCompanies, market.latestClosed, market.latestArchived, market.latestPublished,
    market.readErrors.length ? 'Archiefcontrole nodig' : market.latestPublished === market.latestClosed ? 'Actueel in deze build' : 'Verwerking loopt achter',
    sessionCount(market, 'TRADED'), sessionCount(market, 'NO_TRADES'), sessionCount(market, 'SESSION_UNVERIFIED'),
    market.history.any + ' / ' + market.approvedCompanies, market.history.completeUniqueDays,
    market.history.confirmedArchiveDays, market.history.missingSessions,
    market.history.sourceConflictDays + market.history.statusConflictDays,
    market.sourceErrors?.length, market.archiveConflicts?.length,
  ]));
  const exchange = element('exchange');
  for (const market of report.markets) exchange.add(new Option(market.name, market.mic));
  exchange.value = report.markets.some(market => market.mic === 'XAMS') ? 'XAMS' : report.markets[0]?.mic;
  if (report.markets.length) {
    const update = () => showMarket(report.markets.find(market => market.mic === exchange.value));
    exchange.addEventListener('change', update);
    element('history').hidden = false;
    update();
  }
  const refresh = report.forecastSourceRefresh;
  if (refresh) {
    const node = element('forecast-source-refresh');
    const count = status => refresh.results.filter(row => row.status === status).length;
    node.hidden = false;
    node.replaceChildren(expandable('Bronvensters ' + refresh.cutoff + ' · ' + count('ALREADY_REVIEWED') +
      ' eerder bevestigd · ' + count('VERIFIED_ROLLFORWARD') + ' voortgezet · ' + count('REVIEW_UNCONFIRMED') + ' onbevestigd',
      ['Werkelijk uitgevoerd op ' + refresh.finishedAt,
        ...refresh.results.filter(row => row.status === 'REVIEW_UNCONFIRMED').map(row => row.key + ' · ' + row.reason)]));
  }
  showPredictions(report.predictions, report.markets, report.predictionRecords);
}

start().catch(() => {
  element('build').textContent = 'Voor deze versie is geen leesbaar statusbestand beschikbaar.';
});
