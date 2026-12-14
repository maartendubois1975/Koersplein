import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {regionalList} from './southeast.mjs';
import {vehicle} from './central-screen.mjs';
import {validIsin} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {isOfficialBudapestClosedDate,BUDAPEST_CALENDAR_URL} from '../history/providers/budapest-holiday.mjs';

const load = path=>JSON.parse(readFileSync(path));
const local = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest'});
const weekday = date=>![0,6].includes(new Date(date).getUTCDay());
const payload = html=>JSON.parse(html.split('window.dataSourceResults=')[1].split('</script>')[0]);
const end='2026-12-11';

export function history(rows,first) {
  const days={};
  for (const row of rows) {
    const [ts,o,h,l,c,value,volume]=row;
    if (row.length!==7 || !Number.isSafeInteger(ts)) throw Error('CHART_SCHEMA');
    const date=local.format(ts);
    if (date>end) continue;
    if (date in days) throw Error('DUPLICATE_DAY');
    let status='CHECKED';
    if (date<first || !weekday(date) || isOfficialBudapestClosedDate(date)) status='CALENDAR_REVIEW';
    else if (!Number.isSafeInteger(volume)||volume<=0) status='VOLUME_UNVERIFIED';
    else if (![o,h,l,c].every(n=>Number.isFinite(n)&&n>0&&n>=l&&n<=h)) status='PRICE_UNVERIFIED';
    else if (!Number.isFinite(value)||value<l*volume-0.01||value>h*volume+0.01) status='TURNOVER_REVIEW';
    days[date]=status;
  }
  return days;
}

export function profile(html,issuer) {
  const details=html.slice(html.lastIndexOf('<td>Name of security</td>'));
  const field=key=>details.split('<td>'+key+'</td><td>')[1]?.split('</td>')[0].trim();
  const name=field('Name of security'),isin=field('Code of security (ISIN)'),symbol=field('Ticker symbol');
  if (!html.includes('id="issuerName">'+issuer.shortName+'</div>') || !name || !/ordinary share$/i.test(name)
      || vehicle(name) || !validIsin(isin) || !isin.startsWith('HU') || !symbol ||
      !html.includes('<td>ISIN</td><td><span>'+isin+'</span>')) throw Error('IDENTITY_REVIEW');
  const first=new Date(field('First Trading Day')+' UTC').toISOString().slice(0,10);
  const charts=Object.entries(payload(html)).filter(([k])=>k.startsWith('SecurityHistoricDataSource;securityId='));
  if (charts.length!==1) throw Error('CHART_REVIEW');
  const chart=charts[0][1],currency=field('Currency of trading');
  if (chart.chartMetaData.columnSerie!=='QUANTITY'||chart.chartMetaData.currencyId!==currency||
      !['HUF','EUR'].includes(currency)) throw Error('UNITS_REVIEW');
  return {isin,symbol,first,currency,days:history(chart.values,first)};
}

export function match(reg,row,isin,date) {
  const matches=reg.filter(s=>s.isin===isin && s.symbol===row.symbol && s.segment===row.segment &&
    s.model===row.model && s.security_class==='EQTY' && s.security_type==='ORD-SHARE' &&
    s.segment_listing_date && s.segment_listing_date<=date &&
    (!s.segment_delisting_date || date<s.segment_delisting_date));
  if (matches.length!==1 || row.currency!=='EUR' || !matches[0].name || vehicle(matches[0].name)) return null;
  return matches[0];
}

async function build(dir) {
  const sources=[],repairs=[],markets={};
  function read(file,url) {
    const raw=readFileSync(join(dir,file));
    sources.push({file,url,sha256:createHash('sha256').update(raw).digest('hex')});
    return raw.toString();
  }
  const known=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.isin)));
  for (const m of load('data/europe-admission-plan.json').markets)
    for (const s of load(m.inventoryFile).shares) known.add(s.isin);
  for (const [mic,folder,host] of [['XZAP','','zse.hr'],['XLJM','lj/','ljse.si']]) {
    const root='https://rest.'+host+'/web/Bvt9fe2peQ7pwpyYqODM/';
    const reg=JSON.parse(read(folder+'reg',root+'securities/'+mic+'/json?language=EN'));
    if (reg.mic!==mic || reg.date<end) throw Error('REGISTER_MISMATCH');
    const series={},missing=[],sessions=[];
    markets[mic]={series,missing,sessions};
    for (let t=Date.parse('2026-01-01');t<=Date.parse(end);t+=86400000) {
      const date=new Date(t).toISOString().slice(0,10);
      if (!weekday(date)) continue;
      if (!existsSync(join(dir,folder+date))) { missing.push(date); continue; }
      const raw=read(folder+date,root+'price-list/'+mic+'/'+date+'/csv?language=EN');
      const list=regionalList(raw,date,mic);
      sessions.push(date);
      for (const [isin,row] of list) {
        const s=match(reg.securities,row,isin,date);
        if (!s || known.has(isin)) {
          const key=mic+'-'+isin+'-'+row.segment;
          const item=repairs.find(r=>r.key===key);
          if (item) item.count++;
          else repairs.push({key,count:1,reason:known.has(isin)?'EXISTING_ISIN':'REGISTER_REVIEW'});
          continue;
        }
        const key=isin+'-'+s.segment;
        const entry=series[key]??={symbol:s.symbol,first:s.segment_listing_date,delisted:s.segment_delisting_date,days:{}};
        if (entry.symbol!==row.symbol) throw Error('SYMBOL_CHANGE');
        entry.days[date]=row.status;
        if (!['CHECKED','ZERO_REPORTED'].includes(row.status)) repairs.push({mic,isin,date,reason:row.status});
      }
    }
  }
  const base='https://www.bse.hu/pages/';
  const issuers=payload(read('issuers',base+'issuers')).IssuerDataSource.filter(s=>s.instrumentumGroups.some(g=>g.id==='W_SME'));
  const series={};
  markets.XTND={issuerCount:issuers.length,calendar:BUDAPEST_CALENDAR_URL,series};
  for (const issuer of issuers) {
    const id=String(issuer.issuerid);
    const html=read(id,base+'company_profile/$issuer/'+id);
    try {
      const item=profile(html,issuer);
      if (known.has(item.isin)) throw Error('EXISTING_ISIN');
      if (series[item.isin]) { delete series[item.isin]; known.add(item.isin); throw Error('DUPLICATE_ISIN'); }
      if (!Object.values(item.days).includes('CHECKED')) repairs.push({id,reason:'NO_VERIFIED_HISTORY'});
      series[item.isin]={id,...item};
      for (const [date,status] of Object.entries(item.days))
        if (status!=='CHECKED') repairs.push({id,date,reason:status});
    } catch (error) {repairs.push({id,reason:error.message});}
  }
  markets.AeRO={status:'BLOCKED',http:500,urls:['www.bvb.ro','bvb.ro'].map(host=>'https://'+host+'/FinancialInstruments/Markets/Shares?MarketType=SMT')};
  return {mode:'RESEARCH_ONLY',admitted:0,archived:0,confirmedNoTrade:0,markets,sources,repairs,
    scope:'Regional weekday reports in 2026 through Dec 11. Missing reports and absent rows unknown. Zero reports do not certify no trades. Xtend chart history through Dec 11, holiday checks for 2026 only.',
    next:'Retry AeRO. Verify dated register for segment changes and ambiguous issuers. Require operating activity, primary listing, calendar, official close and storage, commercial and transfer rights.'};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
