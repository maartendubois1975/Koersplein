import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { candidateRetirements, loadCandidateListingBoundaries } from '../history/candidate-listing-history.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { parentMic } from '../history/market-definitions.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';

const read = async f => JSON.parse(await readFile(f));
const base = 'research/admission/';
const same = (a,b) => a.isin === b.isin && a.symbol === b.symbol && a.mic === b.mic;
const localVenues = ['XATH','ENAX','XOSL','MERK','XOAS','MTAA','EXGM'];
const date = v => {
  if (!validSessionDate(v?.slice(0,10)) || !v.endsWith('Z') || !Number.isFinite(Date.parse(v))) throw Error('FIRDS_DATE');
  return v.slice(0,10);
};

export async function targets() {
  const athens = await read(base + 'athens/listing-age-2026-12-12.json');
  const admissions = await read(base + 'athens/admissions-2026-12-12.json');
  const rows = athens.rows.map(({symbol,isin,mic,lei,issuerListingDate,segmentSince}) => {
    const admission = admissions.records.find(r => same(r,{symbol,isin,mic}));
    return { symbol, isin, mic, lei, currency:'EUR', issuerListingDate, segmentSince,
      type: admission ? 'NEW_LISTING' : 'ISSUER_PROFILE', expectedStart: admission?.date ?? null };
  });
  const { events } = await loadCandidateListingBoundaries();
  for (const [market, config] of Object.entries(candidateSessionMarkets)) {
    const catalog = await read(config.catalogFile);
    const exits = await candidateRetirements(catalog);
    if (market === 'XMIL') exits.push(await read(base + '2026-12-12/trevi-exit.json'));
    for (const e of [...events.filter(r => parentMic(r.mic) === market), ...exits]) {
      const { symbol, isin, mic } = e;
      const shares = catalog.shares.filter(s => s.isin === isin && s.primaryMic === mic && s.symbol === symbol);
      if (shares.length !== 1 || !/^LEI:[A-Z0-9]{20}$/.test(shares[0].issuerId)) throw Error('FIRDS_CATALOG');
      rows.push({ symbol, isin, mic, lei:shares[0].issuerId.slice(4), currency:shares[0].currency,
        ...(e.effectiveDate ? {type:'EXIT', effectiveDate:e.effectiveDate, lastTradingDate:e.lastTradingDate ?? null}
          : {type:e.type, expectedStart:e.startDate}) });
    }
  }
  return rows;
}

export function inspect(target, payload, observedAt) {
  const {response:r, responseHeader:h} = payload;
  if (h.status !== 0 || h.params.q !== 'isin:' + target.isin || h.partialResults || r.start !== 0 ||
      !r.numFoundExact || r.numFound !== r.docs.length ||
      r.docs.some(d => d.isin !== target.isin || d.type_s !== 'parent')) throw Error('FIRDS_INCOMPLETE');
  const current = r.docs.filter(d => d.latest_received_flag === '1' && d.never_published_flag === '0');
  const selected = current.filter(d => d.mic === target.mic);
  if (selected.length !== 1) throw Error('FIRDS_AMBIGUOUS ' + target.symbol);
  const d = selected[0];
  date(d.publication_date);
  date(observedAt);
  if (Date.parse(d.publication_date) > Date.parse(observedAt) || Date.parse(observedAt) > Date.now() ||
      (d.status !== 'TERM' && date(d.published_from_date) > date(observedAt)) || date(d.valid_from_date) > date(observedAt) ||
      d.published_to_date || d.valid_to_date) throw Error('FIRDS_TIMING ' + target.symbol);
  if (d.lei !== target.lei || !/^[A-Z]{3}$/.test(d.gnr_notional_curr_code) || d.gnr_cfi_code !== 'ESVUFR' ||
      d.mrkt_issr_trdng_rqst_flag !== 'Yes') throw Error('FIRDS_IDENTITY ' + target.symbol);
  const start = date(d.mrkt_trdng_start_date);
  const end = d.mrkt_trdng_trmination_date ? date(d.mrkt_trdng_trmination_date) : null;
  if (target.type === 'EXIT' ? d.status !== 'TERM' || !end || end >= target.effectiveDate || end < start :
    !['UNCH','NEWS','MODF'].includes(d.status) || end || start > date(observedAt)) throw Error('FIRDS_BOUNDARY ' + target.symbol);
  const priorVenues = current.filter(v => v.mic !== target.mic && localVenues.includes(v.mic) &&
    v.status === 'TERM' && v.lei === target.lei && v.gnr_cfi_code === d.gnr_cfi_code &&
    date(v.mrkt_trdng_trmination_date) < start && Date.parse(v.publication_date) <= Date.parse(observedAt))
    .map(v => ({mic:v.mic, end:date(v.mrkt_trdng_trmination_date), recordId:v.id}));
  return { ...target, start, end, priorVenues, recordId:d.id, publication:d.publication_date,
    notionalCurrency:d.gnr_notional_curr_code, issuerRequested:true, rcaMic:d.rca_mic, primaryVerified:false, firstExecutionVerified:false };
}

export async function build(dir) {
  const rows = [];
  for (const t of await targets()) {
    const file = join(dir,t.isin);
    const raw = await readFile(file);
    const observedAt = (await stat(file)).mtime.toISOString();
    const url = 'https://registers.esma.europa.eu/solr/esma_registers_firds/select?q=isin%3A' + t.isin + '&wt=json&rows=200';
    rows.push({...inspect(t,JSON.parse(raw),observedAt), observedAt, url,
      sha256:createHash('sha256').update(raw).digest('hex')});
  }
  return { source:'ESMA FIRDS', retrospectiveOnly:true, modelInput:false, publicationApproved:false, rows };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
