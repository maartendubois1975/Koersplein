import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {YahooChartProvider} from '../history/providers/yahoo-chart.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {validIsin} from './nordic-main.mjs';
import {vehicle} from './central-screen.mjs';

const provider=new YahooChartProvider();
const read=file=>JSON.parse(readFileSync(file));
const zones={XWBO:'Europe/Vienna',XBSE:'Europe/Bucharest'};

// Inspect only local, independently authorized input. No collection or admission.
export function targets(mic) {
  if(!Object.hasOwn(zones,mic)) throw Error('MARKET');
  const vienna=mic==='XWBO';
  const inventory=read('data/euronext-'+(vienna?'vienna':'bucharest')+'.json');
  const verified=vienna?read('research/admission/vienna/candidate-companies.json').shares:[];
  const unique=(s,key)=>inventory.shares.filter(x=>x[key]===s[key]).length===1;
  return inventory.shares.filter(s=>{
    if(s.mic!==mic||!validIsin(s.isin)||!s.symbol||!s.providerSymbol||!provider.supports(s)||
      !['isin','symbol','providerSymbol'].every(k=>unique(s,k))) return false;
    if(!vienna) return ['Premium','Standard'].includes(s.segment)&&s.currency==='RON'&&
      s.isin.startsWith('RO')&&!vehicle(s.company);
    return s.currency==='EUR'&&verified.some(v=>v.isin===s.isin&&v.symbol===s.symbol&&
      v.currency===s.currency&&v.primaryMic===mic&&v.operatingCompanyStatus==='VERIFIED_OPERATING'&&
      v.instrumentType==='Equity Share'&&v.listingSourceUrl.endsWith(s.isin+'/'));
  });
}

export function inspectChart(mic,isin,bytes,now=new Date()) {
  const share=targets(mic).find(s=>s.isin===isin);
  if(!share) throw Error('UNSCREENED');
  const days=closedWindow(mic,now);
  const {chart}=JSON.parse(bytes);
  if(chart?.error||chart?.result?.length!==1) throw Error('CHART');
  const {meta,timestamp,indicators}=chart.result[0];
  provider.validateIdentity(share,meta);
  if(meta.instrumentType!=='EQUITY'||meta.dataGranularity!=='1d'||meta.exchangeTimezoneName!==zones[mic])
    throw Error('BASIS');
  if(!Array.isArray(timestamp)||indicators?.quote?.length!==1) throw Error('SERIES');
  const q=indicators.quote[0];
  for(const key of ['open','high','low','close','volume'])
    if(q[key]!=null&&(!Array.isArray(q[key])||q[key].length!==timestamp.length)) throw Error('ALIGNMENT');
  const states=new Map();
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zones[mic]});
  timestamp.forEach((t,i)=>{
    if(!Number.isSafeInteger(t)||t<0||t*1000>now.getTime()) throw Error('TIME');
    const date=local.format(new Date(t*1000));
    if(!days.includes(date)) throw Error('SESSION');
    const [o,h,l,c,v]=['open','high','low','close','volume'].map(k=>q[k]?.[i]);
    const positive=x=>Number.isFinite(x)&&x>0;
    const state=states.has(date)?'DUPLICATE':
      !positive(o)||!positive(c)?'INCOMPLETE_PAIR':
      (h!=null&&(!positive(h)||h<Math.max(o,c)))||(l!=null&&(!positive(l)||l>Math.min(o,c)))?'CONFLICT':
      !Number.isSafeInteger(v)||v<0?'VOLUME_UNCONFIRMED':v===0?'ZERO_REVIEW':'SECONDARY_PAIR';
    states.set(date,state);
  });
  return {mic,isin,providerSymbol:share.providerSymbol,currency:share.currency,
    sha256:createHash('sha256').update(bytes).digest('hex'),
    sessions:days.map(date=>({date,state:states.get(date)??'MISSING'})),
    storedPairs:0,confirmedNoTrade:0,admitted:0,modelInput:false,publicationApproved:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mic,isin,file]=process.argv.slice(2);
  console.log(JSON.stringify(inspectChart(mic,isin,readFileSync(file))));
}
