import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {readTapeZip} from '../audit/audit-euronext-trade-file.mjs';
import {batch,inspectTape,universe,reconcile} from './euronext-wide.mjs';
import {markets} from './seven-tapes.mjs';
const header = 'TradingDateTime,PublicationDateTime,MifidInstrumentID,Venue,TradeUniqueIdentifier,MifidPrice,MifidQuantity,MifidPriceNotation,MifidCurrency,MmtMarketMechanism,MmtModificationIndicator,MmtNegotiationIndicator,MmtBenchMarkIndicator,MmtContributionToPrice,MmtContingentTransactionIndicator';
const date='2026-12-18',now=new Date('2026-12-20T12:00Z');
const dir=mkdtempSync(join(tmpdir(),'kp-wide-'));
const report={scope:'INTERNAL_DIAGNOSTIC',session:date,storedPairs:0,publicationApproved:false,modelInput:false,markets:[]};
const files={};
let total=0;
try{
  for(const [market,segment] of Object.entries(markets)){
    const {lines}=universe(market,date);
    total+=lines.length;
    const rows=lines.map(({mic,isin},i)=>date+'T08:00:00.000001Z,'+date+'T17:00:00.000002Z,'+
      isin+','+mic+','+(i+1)+',2,20,MONE,'+(market==='XOSL'?'NOK':'EUR')+',1,-,-,-,-,-');
    const csv=['',header,...rows];
    assert.equal(inspectTape(csv,market,date).filter(r=>r.status==='PRINTS_ONLY').length,lines.length);
    assert.equal(inspectTape([...csv,rows[0].replace(/EUR|NOK/,'USD')],market,date)[0].status,'REVIEW_PRINTS');
    assert.equal(reconcile(market,date,{coverage:[{listing:'XXXX:'+lines[0].isin,status:'NO_REFERENCE'}]}).details[0].status,'OTHER_MIC');
    writeFileSync(join(dir,'Trades_Equities.csv'),csv.join('\n'));
    const file=join(dir,segment+'.zip');
    execFileSync('zip',['-q',file,'Trades_Equities.csv'],{cwd:dir});
    files[market+'@'+date]=file;
    const {zipSha256,csvSha256}=await readTapeZip(file);
    report.markets.push({market,segment,zipSha256,csvSha256,listings:1,pairs:1,review:0,noEligiblePrint:0,
      coverage:[{listing:lines[0].listing,status:'NO_REFERENCE'}]});
  }
  const result=await batch(now,[report],files);
  assert.equal(result.storedPairs,0);
  assert.equal(result.sessions.reduce((n,r)=>n+(r.additional?.PRINTS_ONLY??0),0),total-7);
  await assert.rejects(batch(now,[report],{...files,['XAMS@'+date]:files['XBRU@'+date]}),/UNBOUND_TAPE/);
}finally{rmSync(dir,{recursive:true,force:true});}
