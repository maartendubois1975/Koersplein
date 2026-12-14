import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {tradingCalendars, sessionCalendar, latestClosedSession} from '../history/trading-calendar.mjs';

const json=async file=>JSON.parse(await readFile(file));
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const source='https://www.cashmarket.deutsche-boerse.com/resource/blob/1528/b52ea43a2edac92e8283d40645d1c076/data/t7-xetr-allTradableInstruments.csv';
const extra=['XFRA','XMUN','XDUS','XSTU','XHAN','XHAM','XGAT','XBRN','XSAT','XNGM'];
const focus=['XETR','XMAD','XWBO'];

export function reference(raw,date) {
  const [market,updated,header,...lines]=raw.trimEnd().split(/\r?\n/);
  if (market!=='Market:;XETR' || updated!=='Date Last Update:;'+date.split('-').reverse().join('.') ||
      new Date(date).toISOString().slice(0,10)!==date) throw Error('REFERENCE_DATE');
  const names=header.split(';');
  const fields=['ISIN','Mnemonic','MIC Code','Primary Market MIC Code','Currency','Product Status',
    'Instrument Status','Instrument Type','First Trading Date','Last Trading Date','DisableOnBookTrading'];
  const indices=fields.map(k=>names.indexOf(k));
  if (indices.some(i=>i<0 || names.lastIndexOf(names[i])!==i) || !lines.length) throw Error('REFERENCE_SCHEMA');
  const index=new Map();
  for (const line of lines) {
    const cells=line.split(';');
    if (cells.length!==names.length || line.includes('"')) throw Error('REFERENCE_WIDTH');
    const [isin,symbol,mic,primary,currency,product,status,type,start,end,disabled]=indices.map(i=>cells[i]);
    if (mic!=='XETR' || type!=='CS') continue;
    const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
    if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) || !symbol || product!=='Active' || status!=='Active' ||
        disabled!=='N' || !valid(start) || start>date || (end && (!valid(end) || end<date))) continue;
    const matches=index.get(isin) ?? [];
    matches.push({symbol,primary,currency});
    index.set(isin,matches);
  }
  if (!index.size) throw Error('EMPTY_REFERENCE');
  return index;
}

export function compare(mic,share,index) {
  const hits=index.get(share.isin) ?? [];
  if (!hits.length) return 'NO_REFERENCE';
  if (hits.length!==1) return 'AMBIGUOUS';
  const [hit]=hits;
  if (mic==='XETR' && (hit.symbol!==share.symbol || hit.currency!==share.currency)) return 'IDENTITY_CONFLICT';
  if (hit.primary===mic) return 'EXACT_PRIMARY_MIC';
  return mic==='XETR' ? 'VENUE_ONLY' : 'OTHER_OR_UNKNOWN_MIC';
}

// Current reference evidence must never be backdated into these sessions.
export function windowFor(mic,start,now) {
  const last=latestClosedSession(mic,now), sessions=[];
  for (let date=start;date<=last;date=new Date(Date.parse(date)+86400000).toISOString().slice(0,10)) {
    const day=sessionCalendar(mic,date);
    if (day.open) sessions.push({date,halfDay:day.halfDay});
  }
  return sessions;
}

export async function report(raw,observedAt) {
  const now=new Date(observedAt), date=now.toISOString().slice(0,10);
  const index=reference(raw,date);
  const plan=await json('data/europe-admission-plan.json');
  const active=await approvedCompanyUniverse();
  const worklist=active.map(m=>({mic:m.mic,status:'OPERATIONAL',companies:m.shares.length}));
  const repairs=[], windows={};
  for (const m of plan.markets) {
    const {mic}=m, file=m.catalogFile || m.inventoryFile;
    const catalog=await readFile(file), {shares}=JSON.parse(catalog);
    const counts={}, exact=[], venue=[];
    for (const s of shares) {
      const outcome=compare(mic,s,index);
      counts[outcome]=(counts[outcome]??0)+1;
      if (outcome==='EXACT_PRIMARY_MIC') exact.push(s.isin);
      if (focus.includes(mic)) {
        const reasons=[];
        if (s.operatingCompanyStatus!=='VERIFIED_OPERATING') reasons.push('BUSINESS');
        if (s.primaryListingStatus!=='VERIFIED_PRIMARY' || outcome!=='EXACT_PRIMARY_MIC') reasons.push('PRIMARY');
        if (mic==='XETR' && ['VENUE_ONLY','EXACT_PRIMARY_MIC'].includes(outcome)) {
          if (!reasons.includes('BUSINESS')) venue.push(s.isin);
        } else reasons.push('HOME_LISTING');
        if (reasons.length) repairs.push([mic,s.isin,outcome,reasons]);
      }
    }
    if (focus.includes(mic)) windows[mic]=windowFor(mic,'2026-12-03',now);
    worklist.push({mic,file,sha256:hash(catalog),rows:shares.length,counts,exact,
      ...(mic==='XETR'?{operatingVenueMatches:venue}:{}),
      status:m.catalogFile || ['XTAL','XRIS','XLIT'].includes(mic)?'PARTIAL':'PREFLIGHT_BLOCKED',
      calendar:tradingCalendars.markets[mic]??null,daySource:m.daySource??null,
      next:m.collectEnabled?'CHECK_ARCHIVE_AND_RIGHTS':m.catalogFile?'VERIFY_HOME_LIST_AND_DAY_RIGHTS':'VERIFY_OPERATING_REGISTER_AND_SOURCE'});
  }
  const leads=extra.map(mic=>({mic,status:'DISCOVERY_ONLY',references:[...index.values()]
    .filter(v=>v.length===1 && v[0].primary===mic).length})).filter(x=>x.references);
  return {observedAt,source,sha256:hash(raw),publication:false,rights:'Commercial use and transfer unresolved',
    scope:'Current Xetra common shares only. Foreign MIC is a lead, not a local admission. No price import.',
    worklist,leads,windows,repairFields:['mic','isin','referenceResult','blockers'],
    nextByBlocker:{BUSINESS:'Verify issuer activity',PRIMARY:'Reconcile primary venue with official issuer evidence',
      HOME_LISTING:'Verify current home listing, symbol and currency in local register'},repairs};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await report(await readFile(process.argv[2],'utf8'),process.argv[3])));

// Offline diagnostics only. No change to provider permissions or archive eligibility.
export function reviewDay(catalog,date,now,rows) {
  const {mic,shares}=catalog;
  if (!focus.includes(mic) || !sessionCalendar(mic,date).open || date>latestClosedSession(mic,now))
    throw Error('NOT_CLOSED_SESSION');
  const byIsin=new Map(shares.map(s=>[s.isin,s]));
  if (byIsin.size!==shares.length) throw Error('DUPLICATE_CATALOG');
  const seen=new Map();
  for (const r of rows) {
    const s=byIsin.get(r.isin);
    if (!s || seen.has(r.isin) || r.mic!==mic || s.mic!==mic || r.date!==date ||
        !s.symbol || r.symbol!==s.symbol || r.currency!=='EUR' || s.currency!==r.currency)
      throw Error('SESSION_IDENTITY');
    const {open,high,low,close,volume,trades}=r;
    let result='UNVERIFIED';
    if (trades===0 && volume===0 && r.noTradeConfirmed===true &&
        [open,high,low,close].every(x=>x==null)) result='NO_TRADES_REPORTED';
    else if (!Number.isSafeInteger(volume) || volume<=0) result='VOLUME_UNVERIFIED';
    else if (Number.isSafeInteger(trades) && trades>0 && r.basis==='OFFICIAL_CLOSE' &&
        [open,high,low,close].every(x=>Number.isFinite(x) && x>0) &&
        low<=Math.min(open,close) && high>=Math.max(open,close)) result='RANGE_CHECKED';
    seen.set(r.isin,result);
  }
  return {mic,date,publication:false,archiveAllowed:false,rows:shares.map(s=>({
    isin:s.isin,status:seen.get(s.isin)??'MISSING'
  }))};
}
