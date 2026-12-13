import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { admissionReview, candidates } from './athens-admissions.mjs';
import { latestClosedSession, sessionCalendar } from '../history/trading-calendar.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';

const hash = raw => createHash('sha256').update(raw).digest('hex');
const root = 'research/admission/athens/';
const admissions = JSON.parse(await readFile(root + 'admissions-2026-12-12.json')).records;
const sample = JSON.parse(await readFile(root + 'classification-review-2026-12-03.json'));

const registry = await readFile(root + 'listing-age-2026-12-12.json');
if (hash(registry) !== 'b78f82ef7c5a4eea2dbe6564d49f18e1d14f28c4d02a74ed81234905937b6a9a') throw Error('ATHENS_PEER_REGISTRY');
export const profiles = JSON.parse(registry);

// Read only the published history columns. Never evaluate page scripts or export prices.
export function columns(html) {
  const blocks = [...html.matchAll(/cols:(\["t"[^\]]*\]),v:(\[\[.*?\]\])/gs)];
  if (blocks.length !== 1) throw Error('ATHENS_HISTORY_TABLE');
  const keys = JSON.parse(blocks[0][1]);
  if (!['tohlcv', 'tohlcav'].includes(keys.join('')) || keys.some(k => k.length !== 1)) throw Error('ATHENS_HISTORY_COLUMNS');
  const arrays = JSON.parse(blocks[0][2].replace(/([,\[])\.(?=\d)/g, (_, prefix) => prefix + '0.'));
  if (arrays.length !== keys.length || !arrays[0].length ||
      !arrays.every(a => Array.isArray(a) && a.length === arrays[0].length)) throw Error('ATHENS_HISTORY_DIMENSIONS');
  return Object.fromEntries(keys.map((key, i) => [key, arrays[i]]));
}

export function inspectHistory(record, company, history, through) {
  const { symbol, isin, mic, date } = record;
  if (!candidates.some(c => c.symbol === symbol && c.isin === isin && c.mic === mic && c.issuerListingDate === date)) {
    throw Error('ATHENS_HISTORY_ADMISSION');
  }
  return inspectWindow(record, company, history, through);
}

export function inspectPeer(subject, symbol, company, history, through) {
  const profile = profiles.sectorComparisons.find(p => p.symbol === subject);
  const peer = profile?.peers.find(p => p.symbol === symbol);
  const date = candidates.find(c => c.symbol === subject)?.issuerListingDate;
  if (!peer || !date || through < date) throw Error('ATHENS_PEER_IDENTITY');
  const { sources, sessions } = inspectWindow({ ...peer, date }, company, history, through);
  return { ...peer, sources, sessions, continuity: inspectContinuity(sessions, history) };
}

function inspectWindow(record, company, history, through) {
  return inspectSecondary(record, company, history, through, 'ath', 'EUR');
}

export function inspectSecondary({ symbol, isin, mic, date }, company, history, through, exchange, currency) {
  const sources = [company, history].map(({ raw, observedAt }, i) => {
    const url = 'https://stockanalysis.com/quote/' + exchange + '/' + symbol + (i ? '/history/' : '/company/');
    if (!raw.includes('<link rel="canonical" href="' + url + '"') || !raw.includes('(' + exchange.toUpperCase() + ':' + symbol + ')') ||
        !raw.includes('Currency is ' + currency) || !Number.isFinite(Date.parse(observedAt)) ||
        new Date(observedAt).toISOString() !== observedAt || Date.parse(observedAt) > Date.now() ||
        !validSessionDate(through) || through > latestClosedSession(mic, new Date(observedAt))) throw Error('ATHENS_HISTORY_SOURCE');
    return { url, observedAt, sha256: hash(raw) };
  });
  const ids = [...company.raw.matchAll(/>ISIN Number<\/td>\s*<td[^>]*>([^<]+)<\/td>/g)];
  if (ids.length !== 1 || ids[0][1] !== isin) throw Error('ATHENS_HISTORY_ISIN');
  const { t, o, h, l, c, v } = columns(history.raw);
  const reviewed = new Map(), beforeAdmission = [];
  for (const [i, day] of t.entries()) {
    if (!validSessionDate(day) || (i && t[i - 1] <= day) || day > through) throw Error('ATHENS_HISTORY_DATES');
    if (day < date) { beforeAdmission.push(day); continue; }
    if (!sessionCalendar(mic, day).open) throw Error('ATHENS_HISTORY_CLOSED');
    const prices = [o[i], h[i], l[i], c[i]];
    const valid = prices.every(p => Number.isFinite(p) && p > 0) &&
      l[i] <= o[i] && h[i] >= o[i];
    // A vendor can report normalized fractional volume. Only its sign is used.
    const status = !valid || !Number.isFinite(v[i]) || v[i] < 0 ? 'REVIEW_REQUIRED' :
      v[i] === 0 ? 'ZERO_VOLUME_UNCONFIRMED' :
      c[i] < l[i] || c[i] > h[i] ? 'POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE' : 'POSITIVE_VOLUME_INDICATION';
    reviewed.set(day, status);
  }
  const sessions = [];
  for (const d = new Date(date); d.toISOString().slice(0, 10) <= through; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.toISOString().slice(0, 10);
    if (sessionCalendar(mic, day).open) sessions.push({ date: day, status: reviewed.get(day) ?? 'MISSING' });
  }
  return { symbol, mic, isin, date, through, sources, beforeAdmission, sessions };
}

export function continuity(record, company, history, through) {
  const { sessions } = inspectHistory(record, company, history, through);
  return inspectContinuity(sessions, history);
}

function inspectContinuity(sessions, history) {
  const { t, o, h, l, c } = columns(history.raw);
  const exceptions = [];
  for (const [i, day] of sessions.entries()) {
    if (!['ZERO_VOLUME_UNCONFIRMED', 'POSITIVE_VOLUME_CLOSE_OUTSIDE_RANGE'].includes(day.status)) continue;
    const previous = sessions[i - 1];
    const j = t.indexOf(day.date);
    const comparable = previous && !['MISSING', 'REVIEW_REQUIRED'].includes(previous.status);
    exceptions.push({ ...day, previous: previous ?? null,
      samePriorClose: comparable ? c[j] === c[t.indexOf(previous.date)] : null,
      flat: [o[j], h[j], l[j]].every(p => p === c[j]),
      range: c[j] < l[j] ? 'BELOW' : c[j] > h[j] ? 'ABOVE' : 'WITHIN' });
  }
  return exceptions;
}

export async function buildHistoryCheck(dir, through) {
  if (!validSessionDate(through) || through < '2026-12-04') throw Error('ATHENS_SAMPLE_WINDOW');
  const asOf = through + 'T20:00:00.000Z';
  const review = await admissionReview(asOf);
  const events = JSON.parse(await readFile('data/research/world-events-v1.json')).events;
  const results = [];
  for (const record of admissions) {
    const load = async kind => {
      const file = join(dir, record.symbol + '.' + kind);
      return { raw: await readFile(file, 'utf8'), observedAt: (await stat(file)).mtime.toISOString() };
    };
    const check = inspectHistory(record, await load('company'), await load('history'), through);
    const prior = review.results.find(r => r.symbol === record.symbol);
    if (!prior || prior.sessions.length !== 5) throw Error('ATHENS_FIRST_WEEK_INCOMPLETE');
    const firstWeek = prior.sessions.map((day, i) => {
      const vendor = check.sessions[i];
      if (day.date !== vendor.date) throw Error('ATHENS_HISTORY_CALENDAR');
      return { date: day.date, officialReview: day.status, secondary: vendor.status };
    });
    const dates = sample.reviewedSessionFiles.filter(f => f.venue === record.mic).map(f => f.date);
    const expected = sample.candidates.find(s => s.isin === record.isin && s.venue === record.mic).datedExecutionSamples;
    const observed = check.sessions.filter(s => dates.includes(s.date) && s.status.startsWith('POSITIVE_VOLUME_')).length;
    const releases = events.filter(e => prior.eventIds.includes(e.id)).map(e => {
      const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Athens' }).format(new Date(e.available_at));
      const next = check.sessions.find(s => s.date > local);
      return { id: e.id, nextSession: next?.date ?? null, secondary: next?.status ?? null };
    });
    results.push({ ...check, firstWeek, firstExecutionVerified: false, releases,
      sampleOverlap: { dates, officialExecutionCount: expected, secondaryPositiveCount: observed } });
  }
  return { scope: 'RETROSPECTIVE_SECONDARY_ATHENS_CHECK', publicationApproved: false, modelInput: false,
    priceBasisVerified: false, volumeVerified: false, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await buildHistoryCheck(process.argv[2], process.argv[3]), null, 2));
}

// Fixed retrospective sample. Never replace a missing reference with a better performer.
export const references = Object.freeze('AEGN ALPHA BELA ELHA HTO KRI LAMDA MOH PPA PPC PROF SAR'.split(' '));
export function inspectReference(symbol, company, history) {
  const row = profiles.rows.find(r => r.symbol === symbol);
  if (!references.includes(symbol) || !row || row.mic !== 'XATH' || row.chronologyReview ||
      !row.lei || row.stockLinks.length !== 1 || row.stockLinks[0] !== symbol ||
      !(row.issuerListingDate <= '2016-07-02' && row.segmentSince <= '2026-07-02')) {
    throw Error('ATHENS_REFERENCE_IDENTITY');
  }
  const { isin, mic, lei, sector } = row;
  const { sources, sessions } = inspectWindow({ symbol, isin, mic, date: '2026-07-02' },
    company, history, '2026-12-11');
  return { symbol, isin, mic, lei, sector: sector.split(' / ')[0], sources, sessions };
}
