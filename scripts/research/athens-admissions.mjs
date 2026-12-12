import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseAthensDay } from '../../research/admission/athens/day-file.mjs';
import { sessionCalendar, latestClosedSession } from '../history/trading-calendar.mjs';
import { validatePointInTimeEvents } from './external-signals.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const origin = 'https://athens.euronext.com';
const base = 'research/admission/athens/';
const profileBytes = await readFile(base + 'listing-age-2026-12-12.json');
if (hash(profileBytes) !== 'b78f82ef7c5a4eea2dbe6564d49f18e1d14f28c4d02a74ed81234905937b6a9a') throw Error('ATHENS_PROFILE_CHANGED');
const profiles = JSON.parse(profileBytes);
export const candidates = profiles.rows.filter(r => profiles.firstYearCandidates.includes(r.symbol));

export function parseNotice(profile, layout) {
  const { isin, mic, symbol, localIssuerId, issuerListingDate: date } = profile;
  const text = layout.replace(/\s+/g, ' ');
  const [year, month, day] = date.split('-');
  const english = new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'long' });
  const market = { XATH: 'Main Market of Euronext Athens',
    ENAX: 'trading category "ΕΝ.Α. Growth" of the Alternative Market of Euronext Athens' }[mic];
  const lines = [...text.matchAll(/As of (.*?), the ([\d,]+) \(CR\) shares of the company “[^”]+” are admitted to trading on the (.*?), under the “[^”]+” sector\. The OASIS Code is “([A-Z]+)”, the ISIN Code is ([A-Z0-9]+)/g)];
  if (lines.length !== 1 || lines[0][1] !== english || lines[0][3] !== market ||
      lines[0][4] !== symbol || lines[0][5] !== isin || !text.includes('DATE: ' + [day, month, year].join('/')) ||
      !text.includes(' ' + localIssuerId.split(':')[1] + ' Κλάδος/Sector') ||
      !text.split('As of ')[0].includes(' ' + isin + ' ') || !text.includes('Share: ' + symbol + ' / ' + symbol + ' ') ||
      !sessionCalendar(mic, date).open) throw Error('ATHENS_ADMISSION_MISMATCH ' + symbol);
  const shares = Number(lines[0][2].replaceAll(',', ''));
  if (!Number.isSafeInteger(shares) || shares < 1 || !text.includes(' ' + shares.toLocaleString('de-DE') + ' (ΚΟ) / (CR)')) {
    throw Error('ATHENS_SHARE_COUNT');
  }
  return { isin, mic, symbol, localIssuerId, date, shareClass: 'CR', shares,
    primaryVerified: false, firstExecutionVerified: false };
}

export async function projectNotices(dir) {
  const records = [];
  for (const profile of candidates) {
    const id = profile.localIssuerId.split(':')[1];
    const index = await readFile(join(dir, 'corp' + id), 'utf8');
    const page = await readFile(join(dir, 'new' + id), 'utf8');
    const pdf = await readFile(join(dir, 'new' + id + '.pdf'));
    const indexUrl = profile.sources[0].sourceUrl + '/corporate-actions';
    const pageUrl = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const paths = [...page.matchAll(/href="(\/sites\/default\/files\/[^"]+\.pdf)"/g)];
    if (!index.includes('rel="canonical" href="' + indexUrl + '"') || !pageUrl?.startsWith(origin + '/en/more-options/announcements/') ||
        paths.length !== 1 || !pdf.subarray(0, 5).equals(Buffer.from('%PDF-'))) throw Error('ATHENS_NOTICE_SOURCE');
    const rows = [...index.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].filter(m => m[1].includes('href="' + pageUrl.slice(origin.length) + '"'));
    const published = rows[0]?.[1].match(/datetime="([^"]+)"/)?.[1];
    if (rows.length !== 1 || !/\+0[23]:00$/.test(published) || !(Date.parse(published) < Date.parse(profile.issuerListingDate))) {
      throw Error('ATHENS_NOTICE_TIME');
    }
    const layout = execFileSync('pdftotext', ['-layout', '-', '-'], { input: pdf, encoding: 'utf8' });
    records.push({ ...parseNotice(profile, layout), published, availableAt: new Date(published).toISOString(),
      indexUrl, pageUrl, pdfUrl: origin + paths[0][1], indexSha256: hash(index), pageSha256: hash(page), pdfSha256: hash(pdf) });
  }
  return { scope: 'ATHENS_ADMISSION_ONLY', publicationApproved: false, modelInput: false, records };
}

// Evaluate only supplied files. An announced start price cannot substitute for execution.
export function firstWeek(record, files = new Map()) {
  const profile = candidates.find(r => r.isin === record.isin && r.mic === record.mic && r.symbol === record.symbol);
  if (!profile || record.date !== profile.issuerListingDate || record.shareClass !== 'CR' ||
      !sessionCalendar(record.mic, record.date).open) throw Error('ATHENS_WEEK_SCOPE');
  const days = [];
  const cursor = new Date(record.date);
  while (days.length < 5) {
    const date = cursor.toISOString().slice(0, 10);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!sessionCalendar(record.mic, date).open) continue;
    if (!files.has(date)) {
      days.push({ date, status: 'FILE_REQUIRED' });
      continue;
    }
    const { sha256, byIsin } = parseAthensDay(files.get(date), { mic: record.mic, date });
    const row = byIsin.get(record.isin);
    if (!row || row.ticker !== record.symbol) throw Error('ATHENS_FIRST_WEEK_IDENTITY');
    days.push({ date, sha256, status: row.status });
  }
  const i = days.findIndex(d => d.status === 'EXECUTION_REPORTED');
  return { days, firstReportedExecution: i >= 0 ? days[i].date : null,
    firstExecutionVerified: i >= 0 && days.slice(0, i).every(d => d.status === 'NO_EXECUTION_REPORTED') };
}

export function releaseContext(record, events, asOf) {
  const cutoff = Date.parse(asOf);
  if (!Number.isFinite(cutoff) || new Date(cutoff).toISOString() !== asOf) throw Error('ATHENS_CUTOFF');
  if (Date.parse(record.availableAt) > cutoff) return [];
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Athens' });
  const end = String(Number(record.date.slice(0, 4)) + 1) + record.date.slice(4);
  return validatePointInTimeEvents(events).flatMap(event => {
    const time = Date.parse(event.available_at);
    if (!Number.isFinite(time) || !(Date.parse(event.event_at) <= time)) throw Error('ATHENS_EVENT_TIME');
    const date = local.format(time);
    return time <= cutoff && time >= Date.parse(record.availableAt) && date >= record.date && date < end ? [event.id] : [];
  });
}

export async function admissionReview(asOf) {
  if (!Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf) throw Error('ATHENS_CUTOFF');
  const raw = await readFile(base + 'admissions-2026-12-12.json');
  const samples = await readFile(base + 'classification-review-2026-12-03.json');
  if (hash(raw) !== 'ce3719e38d4b04d775b581b2cf6cb6d8d373766f727a3db4c62060823e2ede7d' ||
      hash(samples) !== 'd4977c04f82cb53d24b19d720d8bde319146f5d14ca2b34b76a5a87eb08c6620') throw Error('ATHENS_ARCHIVE_CHANGED');
  const reviewed = JSON.parse(samples);
  const { events } = JSON.parse(await readFile('data/research/world-events-v1.json'));
  const { records } = JSON.parse(raw);
  const results = records.filter(r => r.availableAt <= asOf).map(record => {
    const sample = reviewed.candidates.find(c => c.ticker === record.symbol && c.isin === record.isin && c.venue === record.mic);
    const files = reviewed.reviewedSessionFiles.filter(f => f.venue === record.mic);
    // Aggregate sample counts cannot identify individual executions when coverage is partial.
    const complete = sample.datedExecutionSamples === files.length && new Set(files.map(f => f.date)).size === files.length;
    const week = firstWeek(record);
    for (const day of week.days) {
      const file = files.find(f => f.date === day.date);
      if (complete && file && asOf.slice(0, 10) > reviewed.asOf.slice(0, 10)) {
        day.status = 'PRIOR_REVIEW_EXECUTION_SAMPLE';
        day.sha256 = file.sha256;
      }
    }
    return { symbol: record.symbol, admission: record.date, firstExecutionVerified: false,
      sessions: week.days.filter(day => day.date <= latestClosedSession(record.mic, new Date(asOf))),
      eventIds: releaseContext(record, events, asOf) };
  });
  return { scope: 'RETROSPECTIVE_ATHENS_REVIEW', asOf, publicationApproved: false, modelInput: false, results };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = process.argv[2] === '--review' ? await admissionReview(process.argv[3]) : await projectNotices(process.argv[2]);
  console.log(JSON.stringify(output, null, 2));
}
