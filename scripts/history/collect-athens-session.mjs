import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative, sep, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { parseAthensDay } from '../../research/admission/athens/day-file.mjs';
import { validateCompanyCatalog } from './company-register.mjs';
import { latestClosedSession, sessionCalendar } from './trading-calendar.mjs';
import { sealForwardArchive } from './candidate-forward-archive.mjs';

const root = new URL('../../', import.meta.url);
const contracts = JSON.parse(await fs.readFile(new URL('data/company-register-contracts.json', root)));
const contract = contracts.catalogPreviews.XATH;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function collectAthensSession({ session, regulated, growth, now = new Date(), archiveOptions = {} } = {}) {
  if (!sessionCalendar('XATH', session).open || session > latestClosedSession('XATH', now)) throw Error('ATHENS_SESSION_NOT_CLOSED');
  const bytes = await fs.readFile(new URL('data/' + contract.file, root));
  const catalogSha256 = hash(bytes);
  const catalog = validateCompanyCatalog(JSON.parse(bytes), contract);
  const files = { XATH: parseAthensDay(regulated, { mic: 'XATH', date: session }),
    ENAX: parseAthensDay(growth, { mic: 'ENAX', date: session }) };
  const duplicate = [...files.XATH.byIsin.keys()].some(isin => files.ENAX.byIsin.has(isin));
  if (duplicate) throw Error('ATHENS_CROSS_VENUE_IDENTITY_CONFLICT');
  const rows = [], unresolved = [], counts = {};
  for (const share of catalog.shares) {
    const source = files[share.primaryMic], found = source.byIsin.get(share.isin);
    const matches = found?.ticker === share.symbol && found.mic === share.primaryMic;
    const status = !matches || found.status === 'INCOMPLETE_OR_CONFLICT' || found.close === null ? 'SESSION_UNVERIFIED' :
      found.status === 'EXECUTION_REPORTED' ? 'TRADED' : 'NO_TRADES';
    const reasonCode = !matches ? 'ATHENS_DAY_IDENTITY_MISSING' : status === 'SESSION_UNVERIFIED' ? 'ATHENS_DAY_INCOMPLETE' : null;
    counts[status] = (counts[status] ?? 0) + 1;
    const identity = { isin: share.isin, mic: share.primaryMic, symbol: share.symbol, currency: share.currency };
    rows.push({ ...identity, status, open: status === 'TRADED' ? found.open : null,
      close: status === 'SESSION_UNVERIFIED' ? null : found.close,
      closeType: status === 'TRADED' ? 'EXCHANGE_SESSION_CLOSE' : status === 'NO_TRADES' ? 'EXCHANGE_REFERENCE' : null,
      volume: status === 'SESSION_UNVERIFIED' ? null : found.volume,
      sourceSha256: source.sha256, ...(reasonCode ? { reasonCode } : {}) });
    if (reasonCode) unresolved.push({ ...identity, reasonCode });
  }
  const provenance = { XATH: files.XATH.sha256, ENAX: files.ENAX.sha256 };
  const payload = { schemaVersion: 1, market: 'XATH', session, adjusted: false, provenance, rows };
  return { schemaVersion: 1, scope: 'ATHENS_CANDIDATE_SESSION', market: 'XATH', session,
    catalogSha256, companies: catalog.shares.length, publicationApproved: false, counts, unresolved, provenance,
    forwardArchive: sealForwardArchive(payload, catalogSha256, archiveOptions) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    session: { type: 'string' }, regulated: { type: 'string' }, growth: { type: 'string' }, output: { type: 'string' },
  } });
  if (!values.session || !values.regulated || !values.growth || !values.output) {
    throw Error('Usage: --session YYYY-MM-DD --regulated LOCAL_MAIN_FILE --growth LOCAL_GROWTH_FILE --output OUTSIDE_CHECKOUT_JSON');
  }
  const output = resolve(await fs.realpath(dirname(resolve(values.output))), basename(values.output));
  const child = relative(await fs.realpath(root), output);
  if (!child || child !== '..' && !child.startsWith('..' + sep)) throw Error('ATHENS_OUTPUT_MUST_BE_OUTSIDE_CHECKOUT');
  const [regulated, growth] = await Promise.all([fs.readFile(values.regulated), fs.readFile(values.growth)]);
  const result = await collectAthensSession({ session: values.session, regulated, growth });
  await fs.writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify({ market: result.market, session: result.session, counts: result.counts, output }));
}
