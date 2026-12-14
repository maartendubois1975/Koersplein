import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {validateSnapshot} from '../cloudflare/archive-approved-session.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';
import {sameSourcePrice} from '../../chart.js';
import {validIsin} from './nordic-main.mjs';
import {vehicle} from './central-screen.mjs';

const load=file=>JSON.parse(readFileSync(file));
const base='https://apiweb.bolsasymercados.es/Market/v1/EQ/';
const cutoff='2026-12-14';
const positive=x=>Number.isFinite(x)&&x>0;
export function observation(r) {
  if (!Number.isSafeInteger(r.volume)||r.volume<0) return 'VOLUME_UNKNOWN';
  if (!r.volume) return r.turnover===0?'ZERO_REPORTED':'TURNOVER_REVIEW';
  if (![r.low,r.high,r.last,r.close].every(positive)||r.low>r.last||r.high<r.last) return 'PRICE_REVIEW';
  if (!positive(r.turnover)||r.turnover<r.low*r.volume-.01||r.turnover>r.high*r.volume+.01) return 'TURNOVER_REVIEW';
  if (r.close<r.low||r.close>r.high) return 'REFERENCE_REVIEW';
  return 'RANGE_LAST_CLOSE';
}

export function reconcile(s,b,h) {
  if (!validIsin(s.isin)||b.mainShareISIN!==s.isin||b.companyKey!==s.companyKey||b.listed!==true||
      h.details.isin!==s.isin||!h.details.ticker||h.params.isin!==s.isin||
      [s,b,h.details].some(x=>x.tradingSystem!=='MTF'||x.mtfSegment!==s.mtfSegment)) throw Error('IDENTITY');
  if (h.hasMoreResults!==false||h.totalResults!==h.data.length||h.params.type!=='V'||
      h.params.from!=='20211214'||h.params.to!=='20261213') throw Error('SCOPE');
  const dates=new Set(),checked=[],issues={};
  for(const r of h.data) {
    const d=String(r.date).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
    if(!validSessionDate(d)||d<'2021-12-14'||d>'2026-12-13'||dates.has(d)) throw Error('DATE');
    dates.add(d);
    const status=[0,6].includes(new Date(d).getUTCDay())?'CALENDAR_REVIEW':observation(r);
    if(status==='RANGE_LAST_CLOSE') checked.push(d);
    else (issues[status]??=[]).push(d);
  }
  return {ticker:h.details.ticker,checked:checked.sort(),issues};
}

export function compare(row,bars,date) {
  if (row.status==='NO_TRADES') {
    const e=row.evidence;
    if (bars.length) return 'NO_TRADE_CONFLICT';
    return e&&validSessionDate(date)&&e.date===date&&e.isin===row.isin&&e.mic===row.mic&&e.volume===0&&e.sourceUrl&&
      e.verification==='OFFICIAL_LAST_EXECUTED_DATE_AND_ZERO_VOLUME_SESSION'&&validSessionDate(e.lastTradeDate)&&e.lastTradeDate<date
      ?'NO_TRADES':'NO_TRADE_REVIEW';
  }
  if(row.status!=='TRADED') return row.status;
  if(!bars.length) return 'MISSING_BAR';
  if(bars.length!==1||bars[0].volume!==row.bar.volume||
    !['open','high','low','close'].every(k=>sameSourcePrice(row.bar[k],bars[0][k]))) return 'CONFLICT';
  return 'MATCH';
}

export function audit(catalog) {
  const dir='data/daily-sessions/'+catalog.mic;
  const documents=new Map(),segments={},repairs=[];
  for(const file of readdirSync(dir).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f)&&f.slice(0,10)<=cutoff).sort()) {
    const snap=validateSnapshot(load(join(dir,file)),catalog,catalog.mic);
    if(file!==snap.session+'.json'||!sessionCalendar(catalog.mic,snap.session).open) throw Error('SESSION');
    for(const row of snap.results) {
      const key=row.mic+':'+row.isin;
      const path='data/history/'+key+'.json';
      if (!documents.has(key)) {
        const doc=existsSync(path)?load(path):null;
        if(doc&&(doc.instrument.isin!==row.isin||doc.instrument.mic!==row.mic)) throw Error('ARCHIVE_IDENTITY');
        documents.set(key,Object.groupBy(doc?.bars??[],b=>b.date));
      }
      const out=segments[row.mic]??={counts:{},byIsin:{}};
      const counts=out.byIsin[row.isin]??={};
      const result=compare(row,documents.get(key)[snap.session]??[],snap.session);
      for(const group of [out.counts,counts]) group[result]=(group[result]??0)+1;
      if(!['MATCH','NO_TRADES','NOT_LISTED'].includes(result)) repairs.push({key,date:snap.session,result,path});
    }
  }
  return {segments,repairs};
}

async function build(dir) {
  const sources=[],markets={},repairs=[],archives={};
  const read=(file,url)=>{
    const raw=readFileSync(join(dir,file));
    sources.push({file,url:base+url,sha256:createHash('sha256').update(raw).digest('hex')});
    return JSON.parse(raw);
  };
  const approved=await approvedCompanyUniverse();
  for(const catalog of approved) archives[catalog.mic]=audit(catalog);
  const known=new Set(approved.flatMap(m=>m.shares.map(s=>s.isin)));
  const lisbon=load('data/euronext-lisbon.json').shares;
  markets.ENXL={pending:[]};
  for(const s of lisbon.filter(x=>x.mic==='ENXL'&&!known.has(x.isin))) {
    const file=s.isin+'-ENXL';
    const raw=readFileSync(join(dir,file));
    const path='product/equities/'+file+'/company-information';
    sources.push({file,url:'https://live.euronext.com/en/'+path,sha256:createHash('sha256').update(raw).digest('hex')});
    const html=raw.toString();
    const settings=html.match(/data-drupal-selector="drupal-settings-json">([^<]+)</)?.[1];
    const matched=validIsin(s.isin)&&settings&&JSON.parse(settings).path.currentPath===path&&
      html.includes('<title>'+s.name+' | '+s.isin+' | Company information</title>');
    const reason=!matched?'IDENTITY':/SOCIMI|SIGI|\bSIC\b|REAL ESTATE/i.test(s.name)?'PROPERTY_REVIEW':'ACTIVITY_REVIEW';
    markets.ENXL.pending.push({isin:s.isin,symbol:s.symbol,matched:Boolean(matched),reason});
  }
  const lists=['BMEGrowth','BMEScaleup'].map(name=>{
    const list=read(name,'ListedCompanies?tradingSystem=MTF&mtfSegment='+name+'&page=0&pageSize=0');
    if(list.params.mtfSegment!==name||list.hasMoreResults!==false||list.totalResults!==list.data.length) throw Error('DIRECTORY');
    return list.data;
  });
  const grouped=Object.groupBy(lists.flat(),s=>s.isin);
  for(const [i,rows] of lists.entries()) {
    const mic=i?'SCLE':'GROW', segment=i?'BMEScaleUp':'BMEGrowth';
    const out=markets[mic]={directory:rows.length,sector07:0,series:{}};
    for(const s of rows) {
      const {isin,companyKey}=s;
      if(s.sector==='07') {out.sector07++;continue;}
      if(s.mtfSegment!==segment||known.has(isin)||grouped[isin].length!==1||!validIsin(isin)||
         !/^[A-Z0-9]{5}$/.test(companyKey)) {repairs.push({mic,isin,reason:'REGISTER'});continue;}
      const basic=read('BasicData-'+companyKey,'CompanyData/BasicData?companyKey='+companyKey);
      const profile=read('Profile-'+companyKey,'CompanyData/Profile?companyKey='+companyKey);
      const chart=read('HistoricalSharesPrices-'+isin,'HistoricalSharesPrices?isin='+isin+'&from=20211214&to=20261214&page=0&pageSize=0');
      if(!isin.startsWith('ES')||vehicle(s.name)||/INVERSIONES|SOCIMI|PARTNERS GROUP/i.test(s.name)||
         !profile.profile?.replace(/<[^>]+>/g,'').trim()) {repairs.push({mic,isin,reason:'ISSUER'});continue;}
      try {
        const series=reconcile(s,basic,chart);
        out.series[isin]={companyKey,...series};
        if(!series.checked.length) repairs.push({mic,isin,reason:'NO_CHECKED_HISTORY'});
      } catch(error) {repairs.push({mic,isin,reason:error.message});}
    }
  }
  return {mode:'RESEARCH_ONLY',admitted:0,archived:0,cutoff,markets,repairs,archives,sources,
    scope:'Current segment labels only. No historical membership inferred. BME observations omit open. Zero and absent dates do not prove no trading. Archive checks cover existing session files only.',
    next:'Verify issuer operations, primary listing, calendar and close definition, retention, commercial reuse and transfer. Reconcile conflicts with dated source evidence before any write.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
