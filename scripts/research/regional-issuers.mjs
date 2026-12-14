import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validIsin} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const load=async file=>JSON.parse(await readFile(file));
const digest=raw=>createHash('sha256').update(raw).digest('hex');
const endpoint='https://api.gleif.org/api/v1/lei-records';
const pdfs={2026:'jganubgr/2026-12-08_bk_handelskalender_2026_de_update.pdf',
  2027:'elxjmi3e/2026-12-08_bk_handelskalender_2027_de.pdf'};

export function issuer(response,isin,observedAt) {
  const page=response.meta?.pagination, published=response.meta?.goldenCopy?.publishDate;
  if (!validIsin(isin)||page?.total!==1||page.currentPage!==1||page.lastPage!==1||
      response.data?.length!==1||!(Date.parse(published)<=Date.parse(observedAt))) throw Error('AMBIGUOUS_OR_UNDATED');
  const url=new URL(response.links.first);
  if (url.origin+url.pathname!==endpoint||url.searchParams.getAll('filter[isin]').join()!==isin)
    throw Error('ISIN_BINDING');
  const {id,attributes:a}=response.data[0];
  if (!/^[A-Z0-9]{18}\d{2}$/.test(id)||id!==a.lei||
      BigInt(id.replace(/[A-Z]/g,c=>parseInt(c,36)))%97n!==1n) throw Error('INVALID_LEI');
  if (a.entity.status!=='ACTIVE'||a.entity.category!=='GENERAL'||a.registration.status!=='ISSUED')
    throw Error('ENTITY_REVIEW');
  return {lei:id,published};
}

export function calendar(text,year) {
  if (!text.includes('Handelskalender '+year)||!/Xitaro\s+TradeRebel\s+cats-Direct/.test(text))
    throw Error('CALENDAR_HEADER');
  const dates={};
  const lines=text.split('Bitte berücksichtigen')[0].split(/\r?\n/);
  for (const [i,line] of lines.entries()) {
    const m=line.match(/^\([^,]+, den (\d\d)\.(\d\d)\.(\d{4})\)/);
    if (!m) continue;
    const date=m[3]+'-'+m[2]+'-'+m[1];
    if (m[3]!==year||new Date(date).toISOString().slice(0,10)!==date||dates[date]) throw Error('INVALID_DAY');
    const states=lines[i-1].trim().split(/\s+/);
    if (states.length===2 && lines[i-2].includes('verkürzte') && line.includes('Handelszeiten'))
      states.splice(1,0,'special');
    if (states.length!==3||states.some(x=>!['geschlossen','geöffnet','special'].includes(x))) throw Error('CALENDAR_ROW');
    dates[date]=states.map(x=>({geschlossen:'CLOSED',geöffnet:'OPEN',special:'RESTRICTED'})[x]);
  }
  if (!dates[year+'-01-01']||!dates[year+'-12-31']) throw Error('INCOMPLETE_YEAR');
  return dates;
}

export function screen(s,lei,existing,multiple) {
  const flags=[];
  if (existing.has(lei)) flags.push('APPROVED_ISSUER');
  if (multiple) flags.push('MULTIPLE_SECURITIES');
  if (!s || s.issuerId!=='LEI:'+lei) flags.push('NO_MATCHING_ISSUER_REVIEW');
  else if (s.operatingCompanyStatus!=='VERIFIED_OPERATING'||!s.operatingActivity?.trim()||
      !s.operatingCompanyEvidence?.startsWith('https://')||!/^[a-f0-9]{64}$/.test(s.operatingCompanyDocumentSha256))
    flags.push('ACTIVITY_EVIDENCE_INCOMPLETE');
  return flags;
}

export async function build(dir) {
  const sources=[],markets={},days={},repairs=[],rows=[];
  async function capture(file,url) {
    const path=join(dir,file),raw=await readFile(path);
    const observedAt=(await stat(path)).mtime.toISOString();
    sources.push({file,url,observedAt,sha256:digest(raw)});
    return {raw,observedAt};
  }
  for (const [year,path] of Object.entries(pdfs)) {
    const {raw}=await capture(path.split('/')[0],'https://www.boerse-stuttgart.de/media/'+path);
    Object.assign(days,calendar(execFileSync('pdftotext',['-layout','-','-'],{input:raw}).toString(),year));
  }
  const base='research/admission/2026-12-14/';
  const {venues}=await load(base+'regional-venues.json');
  const compared=(await load(base+'venue-registers.json')).frankfurtComparisons;
  const catalog='research/admission/frankfurt/candidate-companies.json';
  const rawCatalog=await readFile(catalog);
  const review=Object.groupBy(JSON.parse(rawCatalog).shares,s=>s.isin);
  const approved=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.issuerId?.replace(/^LEI:/,''))));
  for (const mic of ['XMUN','XDUS','XSTU','XHAM']) {
    markets[mic]={status:'PARTIAL',issuerMatches:[],activityMatches:[],localSource:mic==='XSTU'?'CALENDAR_ONLY':'HTTP_403'};
    for (const [segment,ids] of Object.entries(venues[mic].references)) {
      for (const isin of ids) {
        if (!compared[mic].matches.includes(isin)) throw Error('VENUE_REFERENCE_MISSING');
        const {raw,observedAt}=await capture(isin,endpoint+'?filter%5Bisin%5D='+isin+'&page%5Bsize%5D=100');
        try {
          rows.push({mic,isin,segment,...issuer(JSON.parse(raw),isin,observedAt)});
        } catch(e) { repairs.push([mic,isin,[e.message]]); }
      }
    }
  }
  const grouped=Object.groupBy(rows,r=>r.lei);
  for (const row of rows) {
    const {mic,isin,lei}=row, matches=review[isin]??[];
    const flags=screen(matches.length===1?matches[0]:null,lei,approved,grouped[lei].length>1);
    markets[mic].issuerMatches.push(row);
    if (flags.length) repairs.push([mic,isin,flags]);
    else markets[mic].activityMatches.push(isin);
  }
  return {sources,catalog,catalogHash:digest(rawCatalog),markets,repairs,uniqueIssuers:Object.keys(grouped).length,
    stuttgart:{columns:['Xitaro','TradeRebel','cats-Direct'],days},admitted:0,publication:false,archiveAllowed:false,
    next:'Verify local primary listing, issuer activity, calendar and price rights including commercial use and transfer. No historical inference from current LEI status.'};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
