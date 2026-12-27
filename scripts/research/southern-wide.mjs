// Read-only technical screening. Never manufacture issuer approval to call madridDay.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {sessionRows,sofiaDay} from '../history/southern-day-review.mjs';
import {observation} from './iberian-segments.mjs';

const root='https://www.bse-sofia.bg/en/';
const dispatch=root+'dashboard/dispatcher/';
const text=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function madrid(s,p,date){
  const day=date.replaceAll('-','');
  const {details,params,data}=p;
  if(details?.tradingSystem!=='SIBE'||details.isin!==s.isin||details.ticker!==s.symbol||
     params?.isin!==s.isin) return 'IDENTITY_REVIEW';
  if(params.type!=='V'||params.from!==day||params.to!==day||p.hasMoreResults!==false||
     !Array.isArray(data)||p.totalResults!==data.length||data.length>1) throw Error('SCOPE');
  if(!data.length) return 'MISSING';
  if(data[0].date!==day) throw Error('DATE');
  const state=observation(data[0]);
  return state==='RANGE_LAST_CLOSE'?'OPEN_MISSING':state==='ZERO_REPORTED'?'ZERO_VOLUME_REVIEW':state;
}

function post(key,params){
  return Object.fromEntries([...Object.entries({...params,language:'en'}).map(([k,v])=>
    [key+'_1[parameters]['+k+']',v]),[key+'_1[frequency]','0']]);
}

// The chart endpoint is keyed by symbol alone. Reject ambiguous cross-market
// matches and require the actual alternative equities table, even if empty.
function checkedSofiaRows(payload,html,date){
  const rows=sessionRows(payload,html,date);
  const base=payload[1].result.tables.filter(t=>
    t.table_name==='BASE ALTERNATIVE MARKET – Equities Segment');
  if(base.length!==1) throw Error('BASE_SEGMENT');
  const [{names,data}]=base;
  if(!Array.isArray(names)||new Set(names).size!==names.length) throw Error('BASE_SCHEMA');
  const seen=new Set(rows.keys());
  for(const values of data){
    const symbol=values[names.indexOf('code')].split('#link:')[0].trim();
    if(!symbol||seen.has(symbol)) throw Error('AMBIGUOUS_SYMBOL');
    seen.add(symbol);
  }
  return rows;
}

export function southernRows(mic,date,bytes,shares,record,source){
  try{
    const files=JSON.parse(text(bytes)),proof=record.files;
    const pending=new Set(Object.keys(files));
    if(!pending.size||pending.size!==Object.keys(proof).length) throw Error();
    function read(key,url,body=null){
      if(!pending.delete(key)) return null;
      const b=Buffer.from(files[key],'base64'),p=proof[key];
      if(!b.length||b.toString('base64')!==files[key]||p.url!==url||
        !isDeepStrictEqual(p.post??null,body)||createHash('sha256').update(b).digest('hex')!==p.sha256)
        throw Error();
      if(key==='session.html') return text(b);
      const value=JSON.parse(text(b));
      if(!value||typeof value!=='object'||Array.isArray(value)) throw Error();
      return value;
    }
    const rows=mic==='XBUL'?checkedSofiaRows(read('session.json',dispatch,
      post('sessionresults',{type:'SESS',sessdate:date})),read('session.html',source),date):null;
    const start=Date.parse(date+'T00:00:00Z')/1000;
    const seen=new Set();
    const review=shares.map(s=>{
      const {symbol,isin,currency:unit}=s;
      if(!symbol||s.mic!==mic||unit!=='EUR'||seen.has(symbol)) throw Error();
      seen.add(symbol);
      let segment=null,status='MISSING_SOURCE';
      if(mic==='XMAD'){
        const p=read(isin,source.replace('{isin}',isin).replaceAll('{yyyymmdd}',date.replaceAll('-','')));
        if(p){
          status=madrid(s,p,date);
          if(status!=='IDENTITY_REVIEW') segment='SIBE';
        }
      }else{
        const profile=read('profile-'+symbol,dispatch,post('profilmarketinfo',{code:symbol}));
        const chart=read('chart-'+symbol,root+'get/charts/history?symbol='+encodeURIComponent(symbol)+
          '&resolution=1D&from='+start+'&to='+(start+86400)+'&countback=1');
        if(profile&&chart){
          if(chart.s==='no_data'&&['t','o','h','l','c','v'].some(k=>
            Object.hasOwn(chart,k)&&(!Array.isArray(chart[k])||chart[k].length))) throw Error('CONTRADICTORY_CHART');
          const fields=profile[1].result.data;
          if(new Set(fields.map(([key])=>key.trim())).size!==fields.length) throw Error();
          try{
            status=sofiaDay(s,profile,chart,rows,date);
            segment=Object.fromEntries(fields)['Market segment'];
            if(status==='CHART_PAIR_LAST_MATCH') status='OFFICIAL_PAIR_UNPROVEN';
          }catch(e){
            if(!['IDENTITY','SEGMENT'].includes(e.message)) throw e;
            status='IDENTITY_REVIEW';
          }
        }
      }
      return {market:mic,mic,symbol,isin,unit,segment,date,status};
    });
    if(pending.size) throw Error();
    return {review,unbound:rows?[...rows.keys()].filter(k=>!seen.has(k)).length:0};
  }catch{throw Error('SOUTHERN_INPUT');}
}
