import assert from 'node:assert/strict';
import { operationsReport } from './operations-report.mjs';
// Exercise reviewed archives independently of the interval between close and collection.
const reviewed = await operationsReport({ now: new Date('2026-12-12T12:00:00Z') });
const report = await operationsReport();
assert.equal(report.markets.filter(market => market.forecastReadiness).length, 5);
class Element {
  constructor(tag = '') { this.tagName = tag; this.children = []; this.hidden = false; this.events = {}; this.value = ''; this.ownText = ''; }
  set textContent(value) { this.ownText = String(value); this.children = []; }
  get textContent() { return this.ownText + this.children.map(child => child.textContent).join(' '); }
  append(...nodes) { for (const node of nodes) this.children.push(...(node.tagName === '#fragment' ? node.children : [node])); }
  replaceChildren(...nodes) { this.children = []; this.ownText = ''; this.append(...nodes); }
  createTHead() { const node = new Element('thead'); this.append(node); return node; }
  createTBody() { const node = new Element('tbody'); this.append(node); return node; }
  insertRow() { const node = new Element('tr'); this.append(node); return node; }
  insertCell() { const node = new Element('td'); this.append(node); return node; }
  add(node) { this.append(node); }
  addEventListener(name, callback) { this.events[name] = callback; }
}
const nodes = new Map();
globalThis.HTMLElement = Element;
globalThis.Option = class extends Element { constructor(label, value) { super('option'); this.textContent = label; this.value = value; } };
globalThis.document = {
  getElementById(id) { if (!nodes.has(id)) nodes.set(id, new Element(id)); return nodes.get(id); },
  createElement: tag => new Element(tag), createDocumentFragment: () => new Element('#fragment'),
};
globalThis.fetch = async url => { assert.equal(url, '../data/operations-status.json'); return { ok: true, json: async () => report }; };
await import('../../status/operations-status.js?actual-status-view');
for (let attempt = 0; attempt < 100 && !nodes.get('scores')?.children.length; attempt++) await new Promise(resolve => setTimeout(resolve, 10));
assert(!nodes.get('build').textContent.includes('geen leesbaar'));
const rows = id => nodes.get(id).children[0].children.find(child => child.tagName === 'tbody').children;
assert.equal(rows('markets').length, 5);
assert.equal(rows('recent-sessions').length, 5);
const recentRepairs = nodes.get('recent-repairs').textContent;
for (const market of report.markets) {
  for (const row of market.recentSessions.calculatedRows) {
    assert(recentRepairs.includes(row.date + ' · ' + row.name + ' · ' + row.symbol + ' · ' + row.label));
  }
}
assert.equal(recentRepairs.includes('Dagarchief ontbreekt'), report.markets.some(market =>
  market.recentSessions.repairs.some(row => row.reason === 'SESSION_ARCHIVE_MISSING')));
assert.equal(rows('europe-admission').length, report.europeAdmission.length);
assert.equal(report.europeAdmission.length, 26);assert.equal(report.europeAdmission.find(row=>row.mic==='XETR').catalogSupplementDate,'2026-11-30');assert(nodes.get('europe-admission').textContent.includes('aangevuld 2026-11-30'));
assert.equal(report.europeAdmission.find(row => row.mic === 'XATH').reviewedCompanies, 89);
assert.equal(report.europeAdmission.filter(row => row.automaticCollection).length, 2);

assert.equal(rows('companies').length, 80);
assert(nodes.get('market-info').textContent.includes('Unieke complete OHLCV-dagen'));
assert(nodes.get('market-info').textContent.includes('herpublicatierechten nog niet vastgelegd'));
for (const preview of report.previews.filter(row => row.dailyArchive)) {
  const {status, session, archiveValidated, reason} = preview.dailyArchive;
  const labels = {REVIEWED:'versleuteld opgeslagen', MISSING:'ontbreekt', BLOCKED:'controle vereist'};
  assert(Object.hasOwn(labels, status));
  assert.equal(archiveValidated, status === 'REVIEWED');
  assert(nodes.get('previews').textContent.includes('Dagarchief ' + session + ' · ' + labels[status]));
  if (status === 'BLOCKED') {
    assert(reason);
    assert.equal(preview.sourceReview.admissionWindow.publicationApproved, false);
  }
  if (preview.recentSessionError) {
    assert.equal(preview.recentSessions, null);
    assert(nodes.get('previews').textContent.includes('Historiedekking vraagt broncontrole · ' + preview.recentSessionError));
  }
}

assert(nodes.get('prediction-counts').textContent.includes(report.predictions.predictions + ' vooraf vastgelegde voorspellingen'));
assert.equal(rows('forecast-readiness').length, report.markets.filter(market => market.forecastReadiness).length);
assert.equal(rows('prediction-records').length, report.predictionRecords.length);
for (const row of report.predictionRecords) assert(nodes.get('prediction-records').textContent.includes(row.recordHash));
if (report.historyRecovery) assert(nodes.get('history-recovery').textContent.includes(String(report.historyRecovery.confirmedRestoredBars)));
if (report.retainedHistoryReview) assert(nodes.get('retained-review').textContent.includes(report.retainedHistoryReview.restoredCompanies + ' ondernemingen'));
if (report.sessionEvidenceReview) assert(nodes.get('session-review').textContent.includes(report.sessionEvidenceReview.reviewedSessions + ' bevestigd zonder handel'));
nodes.get('exchange').value = 'XLIS'; nodes.get('exchange').events.change();
assert.equal(rows('companies').length, 34);
nodes.get('exchange').value = 'XPAR'; nodes.get('exchange').events.change();
assert.equal(rows('companies').length, 664);
if (report.retainedHistoryReview) assert(nodes.get('companies').textContent.includes('NO_COMPLETE_RETAINED_TRADES'));
// Replay a complete candidate window without moving the current forecast cutoff back.
nodes.clear();
globalThis.fetch = async () => ({ ok: true, json: async () => reviewed });
await import('../../status/operations-status.js?reviewed-candidate-view');
for (let attempt = 0; attempt < 100 && !nodes.get('scores')?.children.length; attempt++) await new Promise(resolve => setTimeout(resolve, 10));
assert(nodes.get('previews').textContent.includes(reviewed.previews[0].sourceReview.lastTradeMatches + ' laatste prijzen bevestigd'));
assert(nodes.get('previews').textContent.includes('Herpublicatierechten niet bewezen'));
for (const preview of reviewed.previews) {
  if (['XATH','XWBO','XMAD','XETR'].includes(preview.mic)) {
    assert.equal(preview.companies, {XATH:89,XWBO:51,XMAD:108,XETR:336}[preview.mic]);
    assert.equal(preview.dailyArchive, null);
    continue;
  }
  assert.equal(preview.dailyArchive.status, 'REVIEWED');
  assert.equal(preview.dailyArchive.archiveValidated, true);
  assert(nodes.get('previews').textContent.includes('Dagarchief ' + preview.dailyArchive.session));
  assert(nodes.get('previews').textContent.includes('versleuteld opgeslagen'));
  assert(!JSON.stringify(preview.dailyArchive).includes('ciphertext'));
  assert(!JSON.stringify(preview.dailyArchive).includes('wrappedKey'));
  if (preview.dailyArchive.session === '2026-12-04') {
    assert.equal(preview.dailyArchive.additionalConfirmedPrices.length, preview.mic === 'XMIL' ? 2 : 4);
    assert(nodes.get('previews').textContent.includes('aanvullende openings- en slotparen bevestigd'));
  }

  assert.equal(preview.recentSessionError, null);
  const recent = preview.recentSessions;
  assert.equal(recent.targetSessions, 14);
  assert.equal(recent.days.length, recent.targetSessions);
  assert.equal(recent.archivedSessions, recent.days.filter(day => day.archived).length);
  assert.equal(recent.completeSessions, recent.days.filter(day => day.complete).length);
  assert(nodes.get('previews').textContent.includes(recent.archivedSessions + '/14 beursdagen opgeslagen'));
  assert(nodes.get('previews').textContent.includes(recent.completeSessions + '/14 dagen volledig'));
  assert(nodes.get('previews').textContent.includes(preview.recentSessions.completePairs+'/'+preview.recentSessions.applicablePairs+' openings- en slotparen'));
  assert(nodes.get('previews').textContent.includes('afzonderlijk van uitgevoerde openingen'));
  const window = preview.sourceReview.admissionWindow;
  assert.equal(window.publicationApproved, false);
  assert.deepEqual(window.sessions.map(row => row.session), ['2026-11-27', '2026-11-30']);
  assert(window.sessions.every(row => row.traded + row.noTrade + row.unverified === preview.expectedCompanies));
  assert.equal(window.chartPoints, window.sessions.reduce((sum, row) => sum + row.traded, 0));
  assert(nodes.get('previews').textContent.includes('Toelatingsproef 2026-11-30 · ' + window.sessions[1].traded + ' verhandeld'));
}

console.log('Actual status renderer: five markets, 80/34 company switch, source evidence, admission blockers and prediction tables PASS');
