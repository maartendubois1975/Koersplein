import { parentMic } from '../history/market-definitions.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadCandidateListingBoundaries } from '../history/candidate-listing-history.mjs';
import { previousCandidateSession } from '../history/candidate-price-reference-core.mjs';
import { inspect } from './firds-listings.mjs';

export function validate(target, event, payload) {
  const {isin,mic,lei,start,observedAt} = target;
  const oldMic = event.predecessor.mic;
  if (event.type !== 'SEGMENT_TRANSFER' || event.isin !== isin || event.predecessor.isin !== isin ||
      event.mic !== mic || event.symbol !== target.symbol || event.startDate !== start || mic === oldMic) throw Error('TRANSFER_KEY');
  const current = inspect(target,payload,observedAt);
  const end = previousCandidateSession(parentMic(mic),start);
  if (current.start !== start || current.recordId !== target.recordId ||
      !current.priorVenues.some(v=>v.mic===oldMic && v.end===end)) throw Error('TRANSFER_END');
  const old = payload.response.docs.filter(d=>d.mic===oldMic && d.never_published_flag==='0');
  const history = old.filter(d=>d.latest_received_flag==='0' && ['NEWS','UNCH','MODF'].includes(d.status) &&
    d.valid_to_date?.slice(0,10)===end && d.published_to_date?.slice(0,10)===end);
  const terminal = old.filter(d=>d.latest_received_flag==='1' && d.status==='TERM');
  if (history.length!==1 || terminal.length!==1 || [...history,...terminal].some(d=>d.lei!==lei ||
      d.gnr_cfi_code!=='ESVUFR' || d.mrkt_issr_trdng_rqst_flag!=='Yes' ||
      !(Date.parse(d.publication_date)<=Date.parse(observedAt)))) throw Error('TRANSFER_IDENTITY');
  const [h]=history;
  const first=h.mrkt_trdng_start_date.slice(0,10);
  const from=[first,h.valid_from_date.slice(0,10),h.published_from_date.slice(0,10)].sort().at(-1);
  if (terminal[0].mrkt_trdng_start_date!==h.mrkt_trdng_start_date || first>end ||
      from>end) throw Error('TRANSFER_INTERVAL');
  return {symbol:target.symbol,isin,lei,oldMic,first,from,end,mic,start,historyId:h.id,
    terminalId:terminal[0].id,currentId:current.recordId,publication:h.publication_date,
    registryUrl:target.url,sha256:target.sha256,observedAt,transferSource:event.sourceUrl,
    transferSha256:event.sourceSha256,ipoEligible:false,priceSourceVerified:false};
}

export async function build(dir) {
  const {rows}=JSON.parse(await readFile('research/admission/2026-12-12/firds-listings.json'));
  const {events}=await loadCandidateListingBoundaries();
  const results=[];
  for (const event of events.filter(e=>e.type==='SEGMENT_TRANSFER')) {
    const target=rows.find(r=>r.isin===event.isin && r.mic===event.mic);
    const bytes=await readFile(join(dir,event.isin));
    if (createHash('sha256').update(bytes).digest('hex')!==target.sha256) throw Error('TRANSFER_SOURCE');
    results.push(validate(target,event,JSON.parse(bytes)));
  }
  return {source:'ESMA FIRDS',retrospectiveOnly:true,publicationApproved:false,modelInput:false,results};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
