import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {blockers,issuerKey,parsePage,calendars,session} from './nordic-main.mjs';

const routes={HEL:['XHEL','FSME'],CPH:['XCSE','DSME'],STO:['XSTO','SSME'],ICE:['XICE','FNIS']};
const base='https://api.nasdaq.com/api/nordic/screener/shares?category=FIRST_NORTH&tableonly=false&market=';
const digest=b=>createHash('sha256').update(b).digest('hex');

export function screen(page,code) {
  const rows=page.data?.instrumentListing?.rows, p=page.data?.pagination;
  if (!Object.hasOwn(routes,code) || page.status?.rCode!==200 || !Array.isArray(rows) ||
      !rows.length || p?.page!==1 || p.totalPages!==1 || p.total!==rows.length ||
      !Number.isFinite(Date.parse(page.status.timestamp))) throw Error('INCOMPLETE_SCREEN');
  const [mic,target]=routes[code];
  return rows.map(r=>{
    if (r.assetClass!=='SHARES' || !r.fullName?.trim() || !r.symbol?.trim() ||
        !/^TX\d+$/.test(r.orderbookId) || (r.micCode && ![mic,target].includes(r.micCode)))
      throw Error('INSTRUMENT_CONFLICT');
    return {...r,mic,target};
  });
}

export function observation(row,calendar) {
  const date=row.lastTradedDate;
  const volume=/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(row.volume)
    ? Number(row.volume.replaceAll(',','')) : NaN;
  const volumeState=!Number.isSafeInteger(volume)?'UNKNOWN':volume===0?'ZERO_REPORTED':'POSITIVE_REPORTED';
  let state='UNDATED';
  if (date) {
    try {
      state=!/^\d{4}-\d\d-\d\d$/.test(date) || date>row.asOf ||
        session(calendar,row.mic,date)==='CLOSED'?'CHECK_DATE':'VERIFY_CLOSE';
    } catch { state='CHECK_DATE'; }
  }
  return {state,volumeState,pricePresent:Boolean(row.lastSalePrice?.trim()),confirmedNoTrade:false};
}

export function review(rows,known,names,calendar) {
  const by=key=>Object.groupBy(rows,key);
  const ids=by(r=>r.isin), issuers=by(r=>issuerKey(r.fullName)), books=by(r=>r.orderbookId);
  const symbols=by(r=>r.mic+'|'+r.symbol);
  return rows.map(r=>{
    const flags=blockers(r,ids[r.isin].length>1,known.has(r.isin));
    if (issuers[issuerKey(r.fullName)].length>1 || names.has(issuerKey(r.fullName))) flags.push('ISSUER_REVIEW');
    if (books[r.orderbookId].length>1 || symbols[r.mic+'|'+r.symbol].length>1) flags.push('BOOK_CONFLICT');
    if (/real estate/i.test(r.sector) || /\b(REIT|SPV|capital|invest|ventures|blank check|trust)\b/i.test(r.fullName))
      flags.push('ACTIVITY_OR_VEHICLE');
    return {isin:r.isin,symbol:r.symbol,book:r.orderbookId,target:r.target,
      segmentConfirmed:r.micCode===r.target,flags,...observation(r,calendar)};
  });
}

export async function build(dir) {
  const main=JSON.parse(await readFile('research/admission/2026-12-14/nordic-main.json'));
  const known=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  const names=new Set(), sources=[],rows=[];
  let calendar;
  for (const src of main.sources) {
    const raw=await readFile(join(dir,src.file));
    if (digest(raw)!==src.sha256) throw Error('REFERENCE_CHANGED');
    if (src.file==='f1') {
      const text=raw.toString();
      if (!text.includes('Markets - First North')) throw Error('MISSING_SEGMENT');
      calendar=calendars(text);
      continue;
    }
    const code=src.file.slice(0,3);
    for (const r of parsePage(JSON.parse(raw),routes[code][0],src.file.slice(4))) {
      known.add(r.isin);
      names.add(issuerKey(r.fullName));
    }
  }
  for (const code of Object.keys(routes)) {
    const raw=await readFile(join(dir,code)), page=JSON.parse(raw);
    const asOf=page.status.timestamp.slice(0,10);
    if (asOf!=='2026-12-14') throw Error('WRONG_SNAPSHOT');
    rows.push(...screen(page,code).map(r=>({...r,asOf})));
    sources.push({code,url:base+code,sha256:digest(raw),observed:page.status.timestamp});
  }
  const checked=review(rows,known,names,calendar);
  const worklist=Object.entries(routes).map(([code,[mic,target]])=>{
    const local=checked.filter(r=>r.target===target);
    return {code,mic,target,status:'PARTIAL',parentSession:session(calendar,mic,'2026-12-14'),
      listed:local.length,reviewQueue:local.filter(r=>!r.flags.length).map(r=>r.isin),
      repairs:local.filter(r=>r.flags.length),observations:local.filter(r=>!r.flags.length),
      next:'Verify segment, primary listing, operating activity and segment exceptions. Require dated authorized EOD history.'};
  });
  return {sources,reference:'nordic-main.json',worklist,admitted:0,archived:0,publication:false,
    rights:'Storage of prices, commercial use and transfer unresolved. No trade inferred from snapshot.'};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
