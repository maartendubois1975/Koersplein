// Private reference comparison only. FIRDS notional currency is not a trading unit.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {parseAthensDay} from '../../research/admission/athens/day-file.mjs';
import {closedWindow} from './europe-session-window.mjs';
import {isValidIsin} from './six-official-symbol-evidence.mjs';
import {regionalSheet} from './regional-wide.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const snapshot='1952d48281ea965e16c9addb47c501e1f68c0cfb47d548cf92dba4b568ed6761';
const growth=JSON.parse(readFileSync('research/admission/athens/preparation.json')).sources.ENAX;
const counts=list=>Object.fromEntries(Object.entries(Object.groupBy(list,x=>x)).map(([k,v])=>[k,v.length]));

export function growthLines(date,bytes,proof,now){
  const source=growth+'/0/'+date.replaceAll('-','')+'/txt';
  if(!closedWindow('ENAX',now).includes(date)||proof?.session!==date||proof.market!=='ENAX'||
    proof.source!==source||!Buffer.isBuffer(bytes)||bytes.length>8000000||hash(bytes)!==proof.sha256)
    throw Error('GROWTH_EVIDENCE');
  const {byIsin}=parseAthensDay(bytes,{mic:'ENAX',date});
  return [...byIsin.values()].map(row=>{
    if(!isValidIsin(row.isin)||!/^[-A-Z0-9._]+$/.test(row.ticker)) throw Error('GROWTH_LINE');
    let status='INCOMPLETE';
    if(row.status==='NO_EXECUTION_REPORTED') status='ZERO_VOLUME_REVIEW';
    if(row.status==='EXECUTION_REPORTED'&&row.volume>=row.trades)
      status=row.close<row.low||row.close>row.high?'CLOSE_OUTSIDE_RANGE':'LINE_PROOF_REQUIRED';
    return {mic:'ENAX',isin:row.isin,symbol:row.ticker,segment:'EN.A. Growth',unit:null,date,status};
  });
}

export function compare(lines,refs,date){
  const index=Map.groupBy(refs,r=>r.mic+':'+r.isin);
  return lines.map(({mic,isin})=>{
    const candidates=index.get(mic+':'+isin);
    if(!candidates) return refs.some(r=>r.isin===isin&&r.mic!==mic)?'OTHER_MIC_ONLY':'NO_REFERENCE';
    if(candidates.length!==1) return 'AMBIGUOUS';
    const [r]=candidates;
    if(r.state!=='REFERENCE_MATCH'||!/^\d{4}-\d\d-\d\d$/.test(r.firstTradingDate)||
      r.firstTradingDate>date) return 'DATE_OR_STATE_REVIEW';
    return 'MIC_ISIN_ONLY';
  });
}

export function report(bytes,inputs,now){
  if(hash(bytes)!==snapshot) throw Error('FIRDS_SNAPSHOT');
  const refs=JSON.parse(bytes),pending=new Set(Object.keys(inputs)),markets={};
  for(const [mic,city] of [['XMAL','malta'],['XATH','athens'],['ENAX',null]]){
    const inventory=city?JSON.parse(readFileSync('data/euronext-'+city+'.json')).shares:null;
    markets[mic]=closedWindow(mic,now).map(date=>{
      const key=mic+'@'+date,packet=inputs[key];
      let lines=inventory;
      if(packet){
        pending.delete(key);
        lines=city?regionalSheet(mic,date,packet.bytes,packet.record,now).review:
          growthLines(date,packet.bytes,packet.record,now);
      }
      return {date,sourceSha256:packet?.record.sha256??null,lines:lines?.length??null,
        references:lines?counts(compare(lines,refs,date)):null,
        outcomes:packet?counts(lines.map(r=>r.status)):null};
    });
  }
  if(pending.size) throw Error('UNUSED_INPUT');
  return {snapshot,markets,storedPairs:0,collectionAuthorized:false,archiveWrite:false,modelInput:false,publicationApproved:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const inputs={};
    for(const arg of process.argv.slice(3)){
      const [,id,file]=/^((?:ENAX|XMAL|XATH)@\d{4}-\d{2}-\d{2})=(.+)$/.exec(arg)??[];
      if(!id||inputs[id]) throw Error('INPUT');
      inputs[id]={bytes:readFileSync(file),record:JSON.parse(readFileSync(file+'.json'))};
    }
    console.log(JSON.stringify(report(readFileSync(process.argv[2]),inputs,new Date()),null,2));
  }catch{console.error('REFERENCE_REPLAY_FAILED');process.exitCode=1;}
}
