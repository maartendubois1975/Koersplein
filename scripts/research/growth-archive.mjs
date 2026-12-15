import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {dailyRow,listingIdentity} from '../../daily-session-view.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';

const parents={ALXP:'XPAR',XMLI:'XPAR',ALXB:'XBRU',MLXB:'XBRU',ENXL:'XLIS',ALXL:'XLIS',XESM:'XDUB',XACD:'XDUB'};
const end='2026-12-14';
async function optional(file) {
  try {return JSON.parse(await readFile(file));}
  catch(e) {if(e.code==='ENOENT') return null; throw e;}
}

export function compare(day,parent,share,snapshot,history) {
  const {mic,isin,symbol}=listingIdentity(share,parent,day);
  if(parents[mic]!==parent||!sessionCalendar(parent,day).open) throw Error('CALENDAR_OR_PARENT');
  if(!snapshot) return 'MISSING_SESSION';
  if(snapshot.session!==day||snapshot.market!==parent) throw Error('SNAPSHOT_IDENTITY');
  const matches=snapshot.results.filter(r=>r.isin===isin&&r.mic===mic);
  if(!matches.length) return 'MISSING_ROW';
  if(matches.length!==1||matches[0].symbol!==symbol) return 'IDENTITY_REVIEW';
  const i=history?.instrument;
  if(history&&(i.isin!==isin||i.mic!==mic||i.symbol!==symbol||i.currency!=='EUR')) return 'HISTORY_IDENTITY';
  const bars=history?.bars.filter(b=>b.date===day)??[];
  const [r]=matches;
  if(!['TRADED','NO_TRADES'].includes(r.status)) return 'UNRESOLVED';
  const url='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+isin+'-'+mic;
  if(r.provider!=='euronext-live'||r.sourceUrl!==url) return 'SOURCE_REVIEW';
  if(r.status==='NO_TRADES'){
    if(bars.length||r.bar) return 'CONFLICT';
    const e=r.evidence;
    if(e?.volume!==0) return 'VOLUME_UNCONFIRMED';
    if(e.scope==='RETROSPECTIVE_SESSION_STATUS_ONLY') return 'RETROSPECTIVE_REVIEW';
    return e.date===day&&e.isin===isin&&e.mic===mic&&e.sourceUrl===url&&
      e.status==='NO_TRADES'&&e.provider===r.provider&&
      e.verification==='OFFICIAL_LAST_EXECUTED_DATE_AND_ZERO_VOLUME_SESSION'&&
      /^\d{4}-\d\d-\d\d$/.test(e.lastTradeDate)&&e.lastTradeDate<day&&
      Number.isFinite(Date.parse(e.lastTradeDate))&&new Date(e.lastTradeDate).toISOString().startsWith(e.lastTradeDate)&&
      /^[a-f0-9]{64}$/.test(e.quoteSha256)?'NO_TRADES':'PROOF_REVIEW';
  }
  if(!history) return 'MISSING_HISTORY';
  if(!Number.isSafeInteger(r.bar?.volume)||r.bar.volume<=0) return 'VOLUME_UNCONFIRMED';
  if(!dailyRow(snapshot,share,parent)) return 'BAR_REVIEW';
  if(!bars.length) return 'MISSING_BAR';
  return bars.length===1&&['open','high','low','close','volume'].every(k=>bars[0][k]===r.bar[k])
    ?'MATCH':'CONFLICT';
}

export async function build(){
  const markets={};
  for(const {mic:parent,shares} of await approvedCompanyUniverse()){
    if(!Object.values(parents).includes(parent)) continue;
    const cache=new Map();
    for(let n=1;n<=14;n++){
      const day='2026-12-'+String(n).padStart(2,'0');
      if(sessionCalendar(parent,day).open)
        cache.set(day,await optional('data/daily-sessions/'+parent+'/'+day+'.json'));
    }
    for(const share of shares){
      const {mic,isin,storageKey}=listingIdentity(share,parent,end);
      if(!Object.hasOwn(parents,mic)) continue;
      const m=markets[mic]??={parent,sessions:[...cache.keys()],counts:{},series:[],repairs:[]};
      const h=await optional('data/history/'+storageKey+'.json');
      const series={isin,historyPresent:Boolean(h),matched:[],noTrade:[]};
      for(const [day,snapshot] of cache){
        const state=compare(day,parent,share,snapshot,h);
        m.counts[state]=(m.counts[state]??0)+1;
        if(state==='MATCH') series.matched.push(day);
        else if(state==='NO_TRADES') series.noTrade.push(day);
        else m.repairs.push([isin,day,state]);
      }
      m.series.push(series);
    }
  }
  return {markets,scope:'Approved register only. Stored daily evidence through '+end+'. No new admissions or publication.',
    next:'Review exceptions against dated source and archive. Do not infer no trade from absent bars.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build()));
