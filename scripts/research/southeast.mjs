import {readFile,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {parseBseBars,parseBseIdentity} from '../history/providers/bse-sofia.mjs';
import {vehicle} from './central-screen.mjs';
import {validIsin,issuerKey} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

import {isOfficialBudapestClosedDate} from '../history/providers/budapest-holiday.mjs';

export function previousClose(row) {
  if (!Number.isSafeInteger(row.lastclosedate)||!Number.isFinite(row.lastclose)||row.lastclose<=0) return null;
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest'}).format(row.lastclosedate);
  if (date<startDate||date>endDate||isOfficialBudapestClosedDate(date)||[0,6].includes(new Date(date).getUTCDay())) return null;
  return date;
}

const root='https://www.bse-sofia.bg/en/';
const startDate='2026-01-01',endDate='2026-12-11';
const csv=line=>line.split(',').map(x=>x.replace(/^"|"$/g,''));
export function zagreb(raw,date) { return regionalList(raw,date,'XZAG'); }

export function regionalList(raw,date,mic,{strict=false,includeSegment=false}={}) {
  if (!['XZAG','XLJU','XZAP','XLJM'].includes(mic)) throw Error('UNKNOWN_MARKET');
  const models=mic==='XLJM'?['AUCT']:mic==='XLJU'?['CT','AUCT']:['CT','CTLL'];
  const segments=mic==='XLJM'?['N','O']:mic==='XZAP'?['SS']:mic==='XLJU'?['A','B']:['RP','RO','RR'];
  const [head,...lines]=raw.trim().split(/\r?\n/);
  const keys=csv(head);
  if (strict && (new Set(keys).size!==keys.length ||
      !'date mic segment symbol isin model open_price high_price low_price close_price trade_date num_trades volume turnover security_class security_type price_currency turnover_currency'.split(' ').every(k=>keys.includes(k))))
    throw Error('REGIONAL_SCHEMA');
  if (!lines.length || new Date(date).toISOString().slice(0,10)!==date) throw Error('EMPTY_OR_INVALID');
  const result=new Map();
  for (const line of lines) {
    const fields=csv(line);
    if (fields.length!==keys.length) throw Error('CSV_WIDTH');
    const r=Object.fromEntries(keys.map((k,i)=>[k,fields[i]]));
    if (r.date!==date || r.mic!==mic) throw Error('SESSION_MISMATCH');
    if (!models.includes(r.model)||r.security_class!=='EQTY'||r.security_type!=='ORD-SHARE'||!segments.includes(r.segment)) continue;
    if (!validIsin(r.isin)||result.has(r.isin)) throw Error(date+' '+r.isin+' '+result.has(r.isin));
    const v=Number(r.volume), n=Number(r.num_trades);
    const [o,h,l,c]=[r.open_price,r.high_price,r.low_price,r.close_price].map(Number);
    let status='PRICE_UNVERIFIED';
    if (!r.volume?.trim()||!Number.isSafeInteger(v)||v<0) status='VOLUME_UNVERIFIED';
    else if (r.num_trades==='0' && v===0) status='ZERO_REPORTED';
    else if (r.trade_date!==date || !Number.isSafeInteger(n)||n<=0||v===0) status='TRADE_UNVERIFIED';
    else if ([o,h,l,c].every(x=>Number.isFinite(x)&&x>=l&&x<=h)&&l>0) status='CHECKED';
    if (strict && status==='CHECKED' && n>v) status='TRADE_UNVERIFIED';
    if (strict && status==='CHECKED') {
      const decimal=x=>/^\d+(\.\d+)?$/.test(x);
      if (![r.open_price,r.high_price,r.low_price,r.close_price,r.volume,r.num_trades,r.turnover].every(decimal) ||
          r.turnover_currency!=='EUR'||!Number.isFinite(h*v)||!Number.isFinite(Number(r.turnover))||
          Number(r.turnover)<=0||Number(r.turnover)<l*v-.01||Number(r.turnover)>h*v+.01)
        status='TURNOVER_REVIEW';
    }
    if (strict && status==='ZERO_REPORTED') {
      const zero=x=>/^0+(?:\.0+)?$/.test(x);
      if (!zero(r.volume)) status='VOLUME_UNVERIFIED';
      else if (!zero(r.turnover)||r.turnover_currency!=='EUR') status='TURNOVER_REVIEW';
    }
    result.set(r.isin,{symbol:r.symbol,currency:r.price_currency,status,...(includeSegment||['XZAP','XLJM'].includes(mic)?{segment:r.segment,model:r.model}:{})});
  }
  if (!result.size) throw Error('NO_EQUITIES');
  return result;
}

export function sofia(profile,share) {
  const id=parseBseIdentity(profile,share.symbol,share.isin);
  const info=Object.fromEntries(profile['1'].result.data);
  return id.market==='BSE Main Market' && id.currency==='EUR' && share.currency==='EUR' &&
    info['Security Type']==='shares' && /^(Premium|Standard) Equities Segment$/.test(info['Market segment']);
}

export function chart(payload) {
  if (payload.s==='no_data') return {};
  const result={};
  for (const t of payload.t) {
    if (!Number.isSafeInteger(t)) throw Error('BAD_TIMESTAMP');
    const date=new Date(t*1000).toISOString().slice(0,10);
    if (date<startDate||date>endDate) continue;
    if (date in result) throw Error('DUPLICATE_DATE');
    result[date]='PRICE_UNVERIFIED';
  }
  for (const b of parseBseBars(payload,{startDate,endDate},'EUR')) result[b.date]='CHECKED';
  payload.t.forEach((t,i)=>{
    const date=new Date(t*1000).toISOString().slice(0,10);
    if (date in result && (!Number.isSafeInteger(payload.v[i])||payload.v[i]<=0)) result[date]='VOLUME_UNVERIFIED';
  });
  return result;
}

export async function build(dir) {
  const files=new Set(await readdir(dir)), sources=[],markets={},repairs=[];
  async function capture(file,url) {
    const path=join(dir,file),raw=await readFile(path);
    sources.push({file,url,sha256:createHash('sha256').update(raw).digest('hex'),observedAt:(await stat(path)).mtime.toISOString()});
    return raw.toString();
  }
  const lists=new Map();
  for (const d of [...files].filter(f=>/^2026-\d\d-\d\d$/.test(f)&&f<=endDate).sort()) {
    const raw=await capture(d,'https://rest.zse.hr/web/Bvt9fe2peQ7pwpyYqODM/price-list/XZAG/'+d+'/csv?language=EN');
    lists.set(d,zagreb(raw,d));
  }
  const html=await capture('f3','https://www.bse.hu/Products-and-Services/Equities-Section');
  const bud=JSON.parse(html.split('window.dataSourceResults=')[1].split('</script>')[0]).TickerDataSource;
  const plan=JSON.parse(await readFile('data/europe-admission-plan.json'));
  const approved=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  const all=[];
  for (const m of plan.markets) all.push(...JSON.parse(await readFile(m.inventoryFile)).shares);
  const ids=Object.groupBy(all,s=>s.isin), names=Object.groupBy(all,s=>issuerKey(s.company||s.name||''));
  for (const mic of ['XBUD','XBSE','XBUL','XZAG']) {
    const shares=all.filter(s=>s.mic===mic);
    const out=markets[mic]={status:mic==='XBSE'?'BLOCKED':'PARTIAL',review:[],history:{},counts:{}};
    for (const s of shares) {
      const {isin,symbol,currency}=s,flags=[];
      if (!validIsin(isin)||ids[isin].length>1||approved.has(isin)) flags.push('IDENTITY_REVIEW');
      if (vehicle(s.name)||names[issuerKey(s.name)].length>1||/fondul|investi.tii|investiții|S\.I\.F\./i.test(s.name)) flags.push('ISSUER_REVIEW');
      let days={};
      if (mic==='XBSE') flags.push(s.segment==="Int'l"?'FOREIGN':'BVB_HTTP_500');
      if (mic==='XBUD') {
        const rows=bud.filter(r=>r.isin===isin && r.seccode===symbol && r.currencyid===currency &&
          ['P','S'].includes(r.listingtypeid) && !r.delistingdate);
        if (rows.length!==1) flags.push('LISTING_REVIEW');
        else {
          const date=previousClose(rows[0]);
          if (date) (out.previousCloseOnly??={})[isin]=date;
          else flags.push('REFERENCE_MISSING');
        }
      }
      if (mic==='XZAG') {
        for (const [date,map] of lists) {
          const row=map.get(isin);
          days[date]=!row?'MISSING':row.symbol!==symbol||row.currency!==currency?'IDENTITY_REVIEW':row.status;
        }
      }
      if (mic==='XBUL') {
        const id='id-'+symbol, bars='bars-'+symbol;
        if (!files.has(id)) flags.push('PROFILE_MISSING');
        else {
          const profile=await capture(id,root+'dashboard/dispatcher/');
          sources.at(-1).post={ 'profilmarketinfo_1[parameters][code]':symbol,
            'profilmarketinfo_1[parameters][language]':'en','profilmarketinfo_1[frequency]':'0'};
          try {
            if (!sofia(JSON.parse(profile),s)) flags.push('SEGMENT_REVIEW');
            else if (!files.has(bars)) flags.push('CHART_MISSING');
            else days=chart(JSON.parse(await capture(bars,root+'get/charts/history?symbol='+symbol+'&resolution=1D&from=1767225600&to=1797033600&countback=10000')));
          } catch(e) {flags.push('SOURCE_REVIEW');}
        }
      }
      if (['XBUL','XZAG'].includes(mic)) {
        const checked=[],issues={};
        for (const [date,status] of Object.entries(days).sort()) {
          out.counts[status]=(out.counts[status]||0)+1;
          if (status==='CHECKED') checked.push(date);
          else (issues[status]??=[]).push(date);
        }
        if (checked.length) out.history[isin]=[checked.length,checked[0],checked.at(-1)];
        else flags.push('NO_CHECKED_BAR');
        if (Object.keys(issues).length) repairs.push([mic,isin,issues]);
      }
      if (flags.length) repairs.push([mic,isin,flags]);
      else out.review.push(isin);
    }
  }
  return {markets,repairs,sources,admitted:0,archiveAllowed:false,publication:false,
    scope:'Observed records only. Sofia chart in current EUR basis. Missing chart dates are unknown.',
    next:'Verify operating issuer, primary listing, calendar, close definition and commercial storage and transfer rights.'};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
