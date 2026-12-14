import {validatePointInTimeEvents} from './external-signals.mjs';
import {pathToFileURL} from 'node:url';
import {evidence} from './athens-predecessors.mjs';

const index='https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html';
const codes=['0205~001d26959b','0319~3057739775','0430~81b7179e6f','0611~4d41bd5e83',
  '0723~29f24d99bc','0910~314e508016','1029~9a493adf17'];
const norway=['01-22','03-26','05-07','06-18','08-13','09-24','11-05'];
const bps=s=>Math.round(Number(s)*100);
export function release(html,date,bank){
  const stamp=html.match(/property="article:published_time"\s+content="([^"]+)"/)?.[1];
  const text=html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
  if(bank==='ECB'){
    const m=text.match(/deposit facility, the main refinancing operations and the marginal lending facility will (remain unchanged at|be increased to) ([\d.]+)%, ([\d.]+)% and ([\d.]+)% respectively([.,])/);
    if(stamp!==date||!m||!m.slice(2,5).every(n=>/^\d+\.\d{2}$/.test(n))) throw Error('ECB_RELEASE');
    const effect=text.match(/respectively, with effect from (\d+ [a-z]+ 2026)\./i);
    if(Boolean(effect)!==(m[1]==='be increased to')) throw Error('ECB_EFFECT');
    return {action:effect?'RAISE':'HOLD',ratesBps:{deposit:bps(m[2]),refinancing:bps(m[3]),marginal:bps(m[4])},
      effectiveDate:effect?new Date(effect[1]+' UTC').toISOString().slice(0,10):null,
      timeBasis:'SCHEDULE_14_15_CET_CONSERVATIVE',available_at:date+'T13:15:00Z'};
  }
  const [year,month,day]=date.split('-').map(Number);
  const title=html.match(/<h1>Policy rate (kept unchanged at|raised to) (\d+(?:\.\d{1,2})?)(?:%| percent)<\/h1>/);
  if(bank!=='NB'||!title||stamp!==month+'/'+day+'/'+year+' 10:00:00&#x202F;AM'||!html.includes('class="time">10:00</span>'))
    throw Error('NB_RELEASE');
  const oslo=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',hour:'2-digit',minute:'2-digit'});
  const utc=['08','09'].map(h=>date+'T'+h+':00:00Z').find(t=>oslo.format(new Date(t))==='10:00');
  if(!utc) throw Error('NB_ZONE');
  return {action:title[1]==='raised to'?'RAISE':'HOLD',ratesBps:{policy:bps(title[2])},
    timeBasis:'PUBLISHED_OSLO',available_at:utc};
}
export async function build(dir){
  const schedule=[];
  const page=await evidence(dir,'index',index,schedule);
  if(!page.toString().includes('published in a press release at 14:15 CET')) throw Error('ECB_SCHEDULE');
  const events=[];
  for(const bank of ['ECB','NB']){
    let last;
    for(const code of bank==='ECB'?codes:norway){
      const ecb=bank==='ECB';
      const date='2026-'+(ecb?code.slice(0,2)+'-'+code.slice(2,4):code);
      const file=ecb?'ecb.mp26'+code+'.en.html':date+'-rate';
      const url=ecb?'https://www.ecb.europa.eu/press/pr/date/2026/html/'+file:
        'https://www.norges-bank.no/en/news-events/news/Press-releases/2026/'+file+'/';
      const sources=[];
      const raw=await evidence(dir,file,url,sources);
      const data=release(raw.toString(),date,bank);
      const rate=data.ratesBps[ecb?'deposit':'policy'];
      if(last!==undefined&&rate-last!==(data.action==='RAISE'?25:0)) throw Error('RATE_SEQUENCE');
      if(Date.parse(data.available_at)>Date.parse(sources[0].observedAt)) throw Error('EARLY_CAPTURE');
      events.push({id:bank.toLowerCase()+'-policy-'+date,bank,family:'rates',source:ecb?'European Central Bank':'Norges Bank',markets:ecb?['XMIL','XATH']:['XOSL'],
        ...data,sourceUrl:url,sourceSha256:sources[0].sha256,observedAt:sources[0].observedAt,
        revisionTime:null,changeBps:last===undefined?null:rate-last});
      last=rate;
    }
  }
  return {schedule,retrospectiveOnly:true,modelInput:false,publicationApproved:false,
    events:validatePointInTimeEvents(events).sort((a,b)=>a.available_at.localeCompare(b.available_at))};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
