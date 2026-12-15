import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validSessionDate} from '../../daily-session-view.mjs';
import {sessionCalendar} from './trading-calendar.mjs';
import {parseBseSession,parseBseBars} from './providers/bse-sofia.mjs';
import {observation} from '../research/iberian-segments.mjs';
import {sofia} from '../research/southeast.mjs';
import {europeAdmissionPlan} from './europe-admission.mjs';

export function madridDay(share,payload,date) {
  if (!sessionCalendar('XMAD',date).open) throw Error('CLOSED');
  const {details,params,data,totalResults,hasMoreResults}=payload;
  const day=date.replaceAll('-','');
  if (share.operatingCompanyStatus!=='VERIFIED_OPERATING' || share.currency!=='EUR' ||
      share.primaryMic!=='XMAD'||details?.tradingSystem!=='SIBE'||details.isin!==share.isin||
      details.ticker!==share.symbol||params?.isin!==share.isin) throw Error('IDENTITY');
  if (params.type!=='V'||params.from!==day||params.to!==day||hasMoreResults!==false||
      !Array.isArray(data)||totalResults!==data.length||data.length>1) throw Error('SCOPE');
  if (!data.length) return 'MISSING';
  if (data[0].date!==day) throw Error('DATE');
  const status=observation(data[0]);
  return status==='RANGE_LAST_CLOSE'?'CLOSE_ONLY':status;
}

export function sessionRows(payload,html,date) {
  parseBseSession(payload,html,date);
  const rows=new Map();
  for (const segment of ['Premium Equities Segment','Standard Equities Segment']) {
    const tables=payload[1].result.tables.filter(t=>t.table_name==='BSE MAIN MARKET – '+segment);
    if (tables.length!==1) throw Error('SEGMENT');
    const {names,data}=tables[0];
    if (new Set(names).size!==names.length||
        !['code','volume','currency','high','low','last'].every(k=>names.includes(k))) throw Error('SCHEMA');
    for (const values of data) {
      const row=Object.fromEntries(names.map((k,i)=>[k,values[i]]));
      const code=row.code.split('#link:')[0];
      if (!code||rows.has(code)) throw Error('DUPLICATE');
      rows.set(code,{...row,segment});
    }
  }
  return rows;
}

export function sofiaDay(share,profile,chart,rows,date) {
  if (!validSessionDate(date)||share.mic!=='XBUL'||!sofia(profile,share)) throw Error('IDENTITY');
  const row=rows.get(share.symbol);
  if (row && (row.currency!=='EUR'||row.segment!==Object.fromEntries(profile[1].result.data)['Market segment']))
    throw Error('SEGMENT');
  if (chart.s==='no_data') return row?.volume>0?'CHART_MISSING':'MISSING';
  if (chart.t?.length!==1||chart.t[0]!==Date.parse(date+'T00:00:00Z')/1000) throw Error('DATE');
  if (!Number.isSafeInteger(chart.v?.[0])||chart.v[0]<=0) return 'VOLUME_UNCONFIRMED';
  const [bar]=parseBseBars(chart,{startDate:date,endDate:date},'EUR');
  if (!bar) throw Error('PRICE');
  if (!row) return 'SESSION_ROW_MISSING';
  if (row.volume!==bar.volume) return 'VOLUME_CONFLICT';
  if (row.high!==bar.high||row.low!==bar.low||row.last!==bar.close) return 'PRICE_CONFLICT';
  return 'CHART_PAIR_LAST_MATCH';
}

const json=async path=>JSON.parse(await readFile(path));
export async function sourcePlan(date) {
  if (!validSessionDate(date)) throw Error('DATE');
  const day=date.replaceAll('-','');
  const start=Date.parse(date+'T00:00:00Z')/1000;
  const root='https://www.bse-sofia.bg/en/';
  const requests=[];
  for (const plan of europeAdmissionPlan.markets.filter(m=>['XMAD','XBUL'].includes(m.mic))) {
    const {shares}=await json(plan.catalogFile||plan.inventoryFile);
    if (plan.mic==='XMAD') {
      if (sessionCalendar('XMAD',date).open) for (const {isin} of shares)
        requests.push({file:isin,url:plan.daySource.replace('{isin}',isin).replaceAll('{yyyymmdd}',day)});
      continue;
    }
    const ids=(await json('research/admission/2026-12-14/southeast.json')).markets.XBUL.review;
    requests.push({file:'session.html',url:plan.daySource.replace('{date}',date)},
      {file:'session.json',url:root+'dashboard/dispatcher/',post:{
        'sessionresults_1[parameters][language]':'en','sessionresults_1[parameters][type]':'SESS',
        'sessionresults_1[parameters][sessdate]':date,'sessionresults_1[frequency]':'0'}});
    for (const {isin,symbol} of shares.filter(s=>ids.includes(s.isin))) {
      requests.push({file:'profile-'+symbol,isin,url:root+'dashboard/dispatcher/',post:{
        'profilmarketinfo_1[parameters][code]':symbol,'profilmarketinfo_1[parameters][language]':'en',
        'profilmarketinfo_1[frequency]':'0'}},
        {file:'chart-'+symbol,isin,url:root+'get/charts/history?symbol='+encodeURIComponent(symbol)+
          '&resolution=1D&from='+start+'&to='+(start+86400)+'&countback=1'});
    }
  }
  if (new Set(requests.map(r=>r.file)).size!==requests.length) throw Error('DUPLICATE_REQUEST');
  return requests;
}

export async function review(dir,date) {
  if (!validSessionDate(date)) throw Error('DATE');
  const report={date,scope:'RESEARCH_ONLY',admitted:0,storedPairs:0,publicationApproved:false,modelInput:false,markets:{}};
  for (const mic of ['XMAD','XBUL']) {
    const plan=europeAdmissionPlan.markets.find(m=>m.mic===mic);
    const out=report.markets[mic]={adapter:plan.adapter,counts:{},decisions:{},sha256:{}};
    async function read(file) {
      const bytes=await readFile(join(dir,file));
      out.sha256[file]=createHash('sha256').update(bytes).digest('hex');
      return file.endsWith('.html')?bytes.toString():JSON.parse(bytes);
    }
    let {shares}=await json(plan.catalogFile||plan.inventoryFile);
    let rows;
    if (mic==='XBUL') {
      const ids=(await json('research/admission/2026-12-14/southeast.json')).markets.XBUL.review;
      shares=shares.filter(s=>ids.includes(s.isin));
      try { rows=sessionRows(await read('session.json'),await read('session.html'),date); }
      catch { out.blocked='SESSION_UNVERIFIED'; continue; }
    }
    if (!shares.length||new Set(shares.map(s=>s.isin)).size!==shares.length) throw Error('REGISTER');
    for (const s of shares) {
      let status;
      try {
        status=mic==='XMAD'?madridDay(s,await read(s.isin),date):
          sofiaDay(s,await read('profile-'+s.symbol),await read('chart-'+s.symbol),rows,date);
      } catch(e) { status=/^[A-Z_]+$/.test(e.message)?e.message:'SOURCE_REVIEW'; }
      out.decisions[s.isin]=status;
      out.counts[status]=(out.counts[status]||0)+1;
    }
  }
  return report;
}
if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(process.argv[2]==='--plan'?await sourcePlan(process.argv[3]):await review(process.argv[2],process.argv[3])));
