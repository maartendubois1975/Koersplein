import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {verifyOpportunity} from './prediction-ledger-core.mjs';
import {sessionCalendar} from '../history/trading-calendar.mjs';
import {horizonEndDate} from './exam-outcomes-core.mjs';

const read=file=>JSON.parse(readFileSync(file));
const snapshot=day=>read('data/daily-sessions/XAMS/'+day+'.json');
const positive=x=>Number.isFinite(x)&&x>0;

// Diagnostic only. Do not write outcomes or train on subsequent sessions.
export function progress(p,cutoff,load=snapshot) {
  verifyOpportunity(p);
  const end=horizonEndDate(p.referenceDate,p.horizonMonths);
  if(p.market!=='XAMS'||!p.frozen||p.currency!=='EUR'||!positive(p.referenceClose)||
     !positive(p.targetPct)||p.referenceDate!==p.selectionDate||p.endDate!==end||
     !Number.isFinite(Date.parse(p.createdAt))) throw Error('SCOPE');
  if(!/^\d{4}-\d\d-\d\d$/.test(cutoff)||new Date(cutoff).toISOString().slice(0,10)!==cutoff||
     cutoff<=p.referenceDate||cutoff>=end) throw Error('INTERIM_ONLY');
  const members=p.benchmarkAtSelection;
  if(!members.length||new Set(members.map(m=>m.isin)).size!==members.length) throw Error('MEMBERS');
  let latest=null,best=null,hit=null,count=0,missed=0,noTrades=0;
  let reference=false;
  for(let t=Date.parse(p.referenceDate);t<=Date.parse(cutoff);t+=86400000) {
    const day=new Date(t).toISOString().slice(0,10);
    if(!sessionCalendar('XAMS',day).open) continue;
    const s=load(day);
    if(s.market!=='XAMS'||s.session!==day||!Number.isFinite(Date.parse(s.generatedAt))||
       Date.parse(s.generatedAt)>=Date.parse(cutoff)+86400000) throw Error('SNAPSHOT');
    const byId=new Map(s.results.map(r=>[r.isin,r]));
    if(byId.size!==s.results.length) throw Error('DUPLICATE');
    function close(isin) {
      const row=byId.get(isin);
      if(!row||row.status!=='TRADED') return null;
      if(row.mic!==p.market||row.bar?.date!==day||!positive(row.bar.close)) throw Error('BAR');
      return row.bar.close;
    }
    const value=close(p.isin);
    if(day===p.referenceDate) {
      if(Date.parse(s.generatedAt)>Date.parse(p.createdAt)||value!==p.referenceClose||
         members.some(m=>!positive(m.referenceClose)||close(m.isin)!==m.referenceClose)) throw Error('REFERENCE');
      reference=true;
      continue;
    }
    if(!reference||Date.parse(p.createdAt)>=Date.parse(day+'T06:00Z')||Date.parse(s.generatedAt)<=Date.parse(p.createdAt)) throw Error('TIMING');
    if(value===null) {
      if(byId.get(p.isin)?.status==='NO_TRADES') noTrades++;
      else missed++;
      continue;
    }
    count++;
    const change=100*(value/p.referenceClose-1);
    best=best===null?change:Math.max(best,change);
    if(!hit&&value*100>=p.referenceClose*(100+p.targetPct)) hit=day;
    const returns=members.map(m=>close(m.isin)===null?null:100*(close(m.isin)/m.referenceClose-1));
    latest={day,change,group:returns.includes(null)?null:returns.reduce((a,b)=>a+b,0)/returns.length};
  }
  if(!reference) throw Error('REFERENCE');
  return {ticker:p.ticker,cutoff,end,target:p.targetPct,count,missed,noTrades,best,hit,latest,groupSize:members.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const ledger=read('data/opportunity-ledger.json');
  const eligible=ledger.filter(p=>p.market==='XAMS'&&!p.legacyUnverified&&p.status==='OPEN');
  console.log(JSON.stringify({excluded:ledger.length-eligible.length,interim:eligible.map(p=>progress(p,process.argv[2]))},null,2));
}
