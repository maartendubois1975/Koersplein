import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';
import { classify } from './listing-continuity.mjs';

const base = 'research/admission/2026-12-12/';
const queries = {
  XATH:'mic:XATH AND gnr_cfi_code:ESVUFR AND latest_received_flag:1 AND status:TERM',
  PROF:'mic:XATH AND isin:GRS095* AND latest_received_flag:1'
};
const crossIssuer = {
  ALPHA:'GRS015003007', ELHA:'GRS281101006', PLAKR:'GRS326003001',
  PROFK:'GRS095001004', TPEIR:'GRS014003032'
};
export async function evidence(dir, name, url, sources) {
  const file = join(dir,name);
  const raw = await readFile(file);
  const observedAt = (await stat(file)).mtime.toISOString();
  if (Date.parse(observedAt) > Date.now()) throw Error('FUTURE_CAPTURE');
  sources.push({url, observedAt, sha256:createHash('sha256').update(raw).digest('hex')});
  return raw;
}

export function parse(payload, query, observedAt) {
  const {responseHeader:h,response:r} = payload;
  if (h.status !== 0 || h.params.q !== query || h.partialResults || r.start !== 0 ||
      !r.numFoundExact || r.numFound !== r.docs.length) throw Error('INCOMPLETE_HISTORY');
  const rows = r.docs.filter(d => d.status === 'TERM');
  if (new Set(rows.map(d => d.isin)).size !== rows.length) throw Error('AMBIGUOUS_HISTORY');
  return rows.map(d => {
    const start = d.mrkt_trdng_start_date?.slice(0,10);
    const end = d.mrkt_trdng_trmination_date?.slice(0,10);
    if (d.mic !== 'XATH' || d.latest_received_flag !== '1' || !['0','1'].includes(d.never_published_flag) ||
        !validSessionDate(start) || !validSessionDate(end) || start > end || end > observedAt.slice(0,10) ||
        !(Date.parse(d.publication_date) <= Date.parse(observedAt))) throw Error('INVALID_HISTORY');
    return {isin:d.isin, lei:d.lei, start, end, cfi:d.gnr_cfi_code, id:d.id,
      neverPublished:d.never_published_flag === '1', publication:d.publication_date};
  });
}

export function evaluate(t, records) {
  const previous = records.filter(d => d.isin !== t.isin && d.end < t.start &&
    (d.lei === t.lei || crossIssuer[t.symbol] === d.isin)).sort((a,b) => b.end.localeCompare(a.end));
  const p = previous[0];
  const distance = p ? (Date.parse(t.start) - Date.parse(p.end)) / 86400000 : null;
  const decision = !p ? 'NO_MATCH' : p.neverPublished ? 'UNPUBLISHED_RECORD' :
    p.lei !== t.lei ? 'DIFFERENT_LEI' : p.cfi !== 'ESVUFR' || distance > 4 ? 'REVIEW' : 'SAME_LEI_CANDIDATE';
  return {symbol:t.symbol, isin:t.isin, lei:t.lei, start:t.start, decision, distance, previous, spliceAllowed:false};
}

export async function build(dir) {
  const sources = [], records = [];
  for (const [file,query] of Object.entries(queries)) {
    const url = 'https://registers.esma.europa.eu/solr/esma_registers_firds/select?' +
      new URLSearchParams({q:query,wt:'json',rows:'500'});
    const raw = await evidence(dir,file,url,sources);
    records.push(...parse(JSON.parse(raw),query,sources.at(-1).observedAt));
  }
  const {rows} = JSON.parse(await readFile(base+'firds-listings.json'));
  const results = rows.filter(t => classify(t) === 'PREDECESSOR_REVIEW').map(t => evaluate(t,records));
  return {source:'ESMA FIRDS', retrospectiveOnly:true, publicationApproved:false, modelInput:false, sources, results};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
