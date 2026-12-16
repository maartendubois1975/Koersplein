import {readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {europeAdmissionPlan} from '../history/europe-admission.mjs';
import {dailyState,listingIdentity} from '../../daily-session-view.mjs';
import {europeWindow} from './europe-session-window.mjs';
import {validIsin} from './nordic-main.mjs';
import {vehicle} from './central-screen.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
export function state(s,share,mic) {
  const r=dailyState(s,share,mic);
  if(['NO_TRADES','NOT_LISTED'].includes(r?.status)) return r.status;
  if(r?.status==='SESSION_UNVERIFIED'&&r.bar) {
    const {date,open,high,low,close,volume}=r.bar;
    if(s.results.some(x=>x.bar===r.bar&&x.status==='TRADED')&&date===s.session&&
      [open,high,low,close].every(x=>Number.isFinite(x)&&x>0)&&
      high>=Math.max(open,close)&&low<=Math.min(open,close)&&
      !(Number.isSafeInteger(volume)&&volume>0)) return 'VOLUME_REVIEW';
  }
  if(r?.status!=='TRADED'||![r.bar.open,r.bar.close].every(x=>Number.isFinite(x)&&x>0))
    return 'MISSING';
  return Number.isSafeInteger(r.bar.volume)&&r.bar.volume>0?'PAIR':'VOLUME_UNCONFIRMED';
}

function history(market,dates) {
  const {mic,shares}=market;
  const dir='data/daily-sessions/'+mic;
  const start=readdirSync(dir).filter(x=>/^\d{4}-\d\d-\d\d\.json$/.test(x)).sort()[0].slice(0,10);
  const rows=shares.map(s=>({market:mic,name:s.name,...listingIdentity(s,mic,dates[1]),
    currency:s.currency,source:'data/daily-sessions/'+mic,selection:'REGISTER',first:null,last:null,pairs:0,volumeUnknown:0,
    noTrades:0,notListed:0,missing:[],recent:{}}));
  for(let t=Date.parse(start);t<=Date.parse(dates[1]);t+=86400000) {
    const day=new Date(t).toISOString().slice(0,10);
    if(!sessionCalendar(mic,day).open) continue;
    let snap;
    try { snap=read(dir+'/'+day+'.json'); } catch(e) { if(e.code!=='ENOENT') throw e; }
    if(snap&&(snap.market!==mic||snap.session!==day||
      new Set(snap.results.map(x=>x.mic+':'+x.isin)).size!==snap.results.length)) throw Error('ARCHIVE_SCOPE');
    rows.forEach((r,i)=>{
      const status=snap?state(snap,shares[i],mic):'MISSING';
      if(dates.includes(day)) r.recent[day]=status;
      if(status==='VOLUME_REVIEW') r.volumeUnknown++;
      else if(status==='MISSING') r.missing.push(day);
      else if(status==='NO_TRADES') r.noTrades++;
      else if(status==='NOT_LISTED') r.notListed++;
      else {
        r.first??=day;
        r.last=day;
        r.pairs++;
        if(status==='VOLUME_UNCONFIRMED') r.volumeUnknown++;
      }
    });
  }
  return rows;
}

export async function follow(now) {
  const windows=new Map((await europeWindow(now)).map(x=>[x.mic,x.dates]));
  const rows=(await approvedCompanyUniverse()).flatMap(m=>history(m,windows.get(m.mic)));
  for(const m of europeAdmissionPlan.markets) {
    const inventory=read(m.inventoryFile);
    const candidates=m.catalogFile?read(m.catalogFile).shares:[];
    const index=new Map(inventory.shares.map(s=>[s.isin,s]));
    const seen=new Set();
    for(const s of [...candidates,...inventory.shares]) {
      if(seen.has(s.isin)) continue;
      seen.add(s.isin);
      const original=index.get(s.isin);
      const name=s.name||s.company;
      const symbol=s.symbol||s.ticker;
      const conflict=original&&((original.symbol||original.ticker)!==symbol||original.currency!==s.currency);
      const selection=!name||!symbol||!validIsin(s.isin)||!s.currency||conflict?'IDENTITY_REVIEW':
        vehicle(name)?'VEHICLE_REVIEW':candidates.includes(s)?'CANDIDATE':'ACTIVITY_REVIEW';
      rows.push({market:m.mic,mic:s.primaryMic||s.mic||m.mic,isin:s.isin,name,symbol,currency:s.currency,
        selection,source:candidates.includes(s)?m.catalogFile:m.inventoryFile});
    }
  }
  const groups=Object.groupBy(rows,r=>r.isin);
  for(const r of rows) if(groups[r.isin].length>1&&r.selection!=='REGISTER') r.selection='MULTIPLE_LISTINGS';
  return rows;
}

// References indicate possible issuer links only. Never inherit a ticker or prices.
export function regional(rows) {
  const base='research/admission/2026-12-14/';
  const {venues}=read(base+'regional-venues.json');
  const {markets}=read(base+'regional-issuers.json');
  const lists=read(base+'venue-registers.json');
  const known=Object.groupBy(rows,r=>r.isin);
  const extra=[];
  for(const [market,v] of Object.entries(venues)) {
    const evidence=markets[market];
    for(const [mic,ids] of Object.entries(v.references)) for(const isin of ids) {
      const issuer=evidence?.issuerMatches.find(x=>x.isin===isin&&x.segment===mic);
      const names=new Set(known[isin]?.map(x=>x.name).filter(Boolean));
      extra.push({market,mic,isin,name:names.size===1?[...names][0]:null,
        lei:issuer?.lei,selection:issuer&&evidence.activityMatches.includes(isin)?
          'PRIMARY_REVIEW':'REFERENCE_ONLY',source:base+'regional-venues.json'});
    }
    if(['XSAT','XNGM'].includes(market)) for(const [name,url] of lists[market].review)
      extra.push({market,mic:market,name,source:url,selection:'ISIN_REQUIRED'});
  }
  return extra;
}

export function csv(rows) {
  const fields=['market','mic','isin','symbol','name','currency','lei','selection','first','last','pairs','noTrades','notListed','volumeUnknown','missing','recent','source'];
  const cell=v=>{
    const value=typeof v==='object'&&v!==null?JSON.stringify(v):String(v??'');
    return '"'+(/^[\s]*[=+@-]/.test(value)?"'":'')+value.replaceAll('"','""')+'"';
  };
  return [fields.join(';'),...rows.map(r=>fields.map(k=>cell(r[k])).join(';'))].join('\r\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
{
  const rows=await follow(new Date());
  console.log(csv(process.argv.includes('--regional')?regional(rows):rows));
}
