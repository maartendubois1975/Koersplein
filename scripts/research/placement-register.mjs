import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { evidence } from './athens-predecessors.mjs';
import { validSessionDate } from '../../daily-session-view.mjs';
import { candidateReviewContext } from '../history/archive-candidate-session-reviews.mjs';

const pages = {
  TLM:'telmes', ALMS:'alia-mentis', OMG:'orange-media-group', CTUS:'cetus-maritime-holdings-limited',
  OUTLT:'outlet-group-holding-asa', VLCC:'volare-shipping-ltd', HEDER:'heder-bank-asa'
};
const iso = value => value.split('/').reverse().join('-');
export function identify(html, target) {
  const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  const ids=[...text.matchAll(/Symbol (\w+) ISIN code (\w+) Code LEI (\w+) Exchange \/ Market (.*?) Trading location (\w+) (?:Capitalization compartment Compartment [A-Z] )?ICB (\d{8}) (.*?) Website address /g)];
  const dates=[...text.matchAll(/Operation IPO date \w+ (\d{2}\/\d{2}\/\d{4}) (?:IPO price .*? )?IPO type (Private placement|Initial Public offering) DOCUMENTATION/g)];
  const files=[...html.matchAll(/class='file-date'>([\d/]+)<\/span>\s*<span [^>]*>\s*<a href="(\/sites\/default\/files\/[^"]+\.pdf)"/gi)];
  if (ids.length!==1 || dates.length!==1 || files.length!==1) throw Error('PLACEMENT_PAGE '+target.symbol);
  const [,symbol,isin,lei,market,city,icb,industry]=ids[0];
  const {mic,start}=target;
  const venue={EXGM:'Euronext Growth Milan',MERK:'Euronext Growth Oslo',XOSL:'Euronext Oslo Børs Oslo'};
  if (symbol!==target.symbol || isin!==target.isin || lei!==target.lei || market+' '+city!==venue[mic] ||
      iso(dates[0][1])!==start || !validSessionDate(start)) throw Error('PLACEMENT_IDENTITY');
  const documentDate=iso(files[0][1]);
  if (!validSessionDate(documentDate) || documentDate>start) throw Error('PLACEMENT_DOCUMENT');
  return {symbol,isin,lei,mic,start,icb,industry,placement:dates[0][2],documentDate,
    documentUrl:'https://live.euronext.com'+files[0][2],publishedAt:null,firstExecutionVerified:false};
}
export async function build(dir) {
  const milan=JSON.parse(await readFile('research/admission/2026-12-13/segment-year.json')).output;
  const oslo=JSON.parse(await readFile('research/admission/2026-12-12/firds-listings.json')).rows;
  const records=[];
  for (const [symbol,slug] of Object.entries(pages)) {
    const targets=[...milan,...oslo.filter(t=>['MERK','XOSL'].includes(t.mic))].filter(t=>t.symbol===symbol);
    if (targets.length!==1) throw Error('PLACEMENT_DUPLICATE');
    const [target]=targets;
    const {catalog,catalogSha256}=await candidateReviewContext(target.mic==='EXGM'?'XMIL':'XOSL','2026-12-11');
    if (catalog.shares.filter(s=>s.primaryMic===target.mic && s.isin===target.isin && s.symbol===symbol &&
        s.issuerId==='LEI:'+target.lei).length!==1) throw Error('PLACEMENT_CATALOG');
    const sources=[];
    const raw=await evidence(dir,slug+'-live.euronext.com','https://live.euronext.com/en/ipo-showcase/'+slug,sources);
    records.push({...identify(raw.toString(),target),catalogSha256,firdsId:target.recordId,
      firdsSha256:target.sha256??target.sources[0].sha256,source:sources[0]});
  }
  return {retrospectiveOnly:true,publicationApproved:false,modelInput:false,records};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
