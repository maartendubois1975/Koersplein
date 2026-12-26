// Diagnostic only. No replacement quote, admission decision or archive output.
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {candidateQuoteFailures} from '../history/candidate-session-review.mjs';
import {candidateReviewContext} from '../history/archive-candidate-session-reviews.mjs';
import {parseEuronextQuoteHeader,parseEuronextHistoryRows,decodeEuronextBody} from '../history/providers/euronext-live.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
export function inspectQuotes(catalog,date,evidence,now){
  if(evidence.market!==catalog.mic||evidence.session!==date||!Array.isArray(evidence.results)||
    evidence.results.length!==catalog.shares.length||typeof evidence.observedAt!=='string'||
    !Number.isFinite(Date.parse(evidence.observedAt))||Date.parse(evidence.observedAt)>+now)throw Error('CAPTURE_CONTEXT');
  const index=new Map(catalog.shares.map((s,i)=>[s.primaryMic+':'+s.isin,i]));
  if(index.size!==catalog.shares.length)throw Error('CAPTURE_DUPLICATE');
  const findings=[];
  for(const source of evidence.results){
    const key=source.mic+':'+source.isin,catalogIndex=index.get(key),share=catalog.shares[catalogIndex];
    if(!share||source.currency!==share.currency||source.symbol!==share.symbol)throw Error('CAPTURE_LINE');
    index.delete(key);
    if(source.error){findings.push({catalogIndex,failed:['SOURCE_ERROR']});continue;}
    const suffix=share.isin+'-'+share.primaryMic;
    if(source.sourceUrl!=='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+suffix||
      typeof source.raw!=='string'||hash(source.raw)!==source.sourceSha256)throw Error('CAPTURE_BYTES');
    const history=parseEuronextHistoryRows(decodeEuronextBody(source.raw),{includePriceDefinitions:true});
    if(JSON.stringify(history)!==JSON.stringify(source.rows))throw Error('CAPTURE_PROJECTION');
    const q=source.quote,failed=candidateQuoteFailures(q,share,now);
    if(q?.raw!==undefined){
      if(typeof q.raw!=='string'||hash(q.raw)!==q.sourceSha256)throw Error('QUOTE_BYTES');
      const projected=parseEuronextQuoteHeader(decodeEuronextBody(q.raw),{...share,mic:share.primaryMic});
      if(Object.entries(projected).some(([k,v])=>q[k]!==v))throw Error('QUOTE_PROJECTION');
    }
    if(failed.length)findings.push({catalogIndex,failed,rawAvailable:q?.raw!==undefined});
  }
  return {findings,checked:catalog.shares.length,archiveWrite:false,publicationApproved:false};
}
export async function inspectCapture(mic,date,bytes,now){
  const {catalog}=await candidateReviewContext(mic,date);
  const evidence=JSON.parse(gunzipSync(bytes,{maxOutputLength:128000000}));
  return inspectQuotes(catalog,date,evidence,now);
}
