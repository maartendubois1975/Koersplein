import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { auditEuronextTapeZip } from '../audit/audit-euronext-trade-file.mjs';
import { candidateSessionMarkets } from '../history/fetch-candidate-session-evidence.mjs';
import { decodeEuronextBody, parseEuronextHistoryRows, parseEuronextQuoteHeader } from '../history/providers/euronext-live.mjs';
import { reconcile, compareVolume } from './delayed-tape-replay.mjs';
import { evidence } from './athens-predecessors.mjs';
import { inspect } from './euronext-session-review.mjs';
import { checkDays } from './transfer-history.mjs';

const hash = b=>createHash('sha256').update(b).digest('hex');
const read = async p=>JSON.parse(await readFile('research/admission/'+p+'.json'));
const session='2026-12-11';
const post={adjusted:'N',startdate:'2026-12-03',enddate:session,nbSession:'100000'};

export function verifyQuote(html,item,row) {
  const header=parseEuronextQuoteHeader(html,item);
  if (!header.identityMatch || header.currency!==item.currency || header.lastTradeDate!==session ||
      header.valuationDate!==session || row.date!==session) throw Error('CLOSE_IDENTITY');
  const text=html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  const last=[...text.matchAll(/Stock (€|NOK) (\d+(?:\.\d+)?) Last traded price 11\/12\/2026 /g)];
  const valuation=[...text.matchAll(/Valuation Close (€|NOK) (\d+(?:\.\d+)?) 11\/12\/2026 /g)];
  const currency=item.currency==='EUR'?'€':'NOK';
  if (last.length!==1 || valuation.length!==1 || last[0][1]!==currency || valuation[0][1]!==currency ||
      Number(last[0][2])!==row.lastTradePrice || Number(valuation[0][2])!==row.close) throw Error('CLOSE_FIELDS');
}

export function resolve(trade,row) {
  const prices=new Set(trade.lastCandidatePrices);
  if (prices.size<2 || !prices.has(row.lastTradePrice) || trade.modifications ||
      !compareVolume(trade,row.volume).agrees || trade.high!==row.high || trade.low!==row.low ||
      !Number.isFinite(row.close) || row.close<=0) throw Error('CLOSE_TAPE');
  return {candidates:prices.size,executionOrderKnown:false,officialLastAmongCandidates:true,
    closeEqualsLast:row.close===row.lastTradePrice,closeAmongCandidates:prices.has(row.close),
    closeEqualsDailyVwap:row.officialVwap==null?null:row.close===row.officialVwap,
    finalIntervalMatches:trade.finalIntervalVolume?trade.finalIntervalVwap===row.close:null,
    closingPhasePriceCount:trade.mic==='EXGM'?trade.closingPhasePrices.length:null};
}

export async function build(dir,tapes) {
  const replay=await read('2026-12-12/delayed-tape-replay');
  const results=[];
  for (const m of replay.markets) {
    const {segment,catalogFile}=candidateSessionMarkets[m.market];
    const daily=await read('daily/'+session+'/'+m.market);
    const bytes=await readFile(catalogFile);
    const file=join(tapes,segment+'.zip');
    if (hash(bytes)!==daily.catalogSha256 || hash(await readFile(file))!==m.zipSha256) throw Error('CLOSE_SOURCE');
    const catalog=JSON.parse(bytes);
    const {tape,csvSha256}=await auditEuronextTapeZip(file,catalog,session);
    if (csvSha256!==m.csvSha256) throw Error('CLOSE_CSV');
    reconcile(catalog,daily,tape,csvSha256);
    for (const trade of tape.listings.filter(t=>t.lastCandidatePrices.length>1)) {
      const {symbol,mic,isin}=trade;
      const item={symbol,mic,isin,currency:m.market==='XMIL'?'EUR':'NOK'};
      const sources=[];
      const key=isin+'-'+mic;
      const get=async type=>(await evidence(dir,key+type,'https://live.euronext.com/en/ajax/'+type+'/'+key,sources)).toString();
      const quote=await get('getDetailedQuote'),table=await get('getHistoricalPricePopup');
      const index=inspect(item,post,quote,table);
      if (index.get(session)!=='POSITIVE_IN_RANGE') throw Error('CLOSE_BAR');
      const rows=parseEuronextHistoryRows(decodeEuronextBody(table),{includePriceDefinitions:true});
      const row=rows.find(r=>r.date===session);
      verifyQuote(decodeEuronextBody(quote),item,row);
      const coverage=checkDays(rows,mic,post.startdate,session);
      results.push({...item,csvSha256,sources,...resolve(trade,row),coverage,
        sessions:[...index].sort(([a],[b])=>a.localeCompare(b)).map(([date,status])=>({date,status}))});
    }
  }
  return {session,post,retrospectiveOnly:true,publicationApproved:false,modelInput:false,results};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(...process.argv.slice(2)),null,2));
}
