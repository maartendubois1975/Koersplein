import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {evidence} from './athens-predecessors.mjs';
import {inspect} from './placement-documents.mjs';

const cases={
  TLM:{index:'EURIBOR',bank:'ECB',scope:'HISTORICAL_TERMS_RECHECK',asOf:'2025-06-30',
    hypothesis:'Controleer aflossing en herfinanciering van de kortlopende leningen voordat rentelasten aan Euribor worden gekoppeld.',
    cues:[[46,'Euribor 360 a 3 mesi, aumentato di uno spread pari a 1,8%','26 migliaia di Euro','nei 12 mesi successivi'],
      [164,'tasso variabile','fisso e pari all\'Euribor a 3 mesi','31 maggio 2026']]},
  ALMS:{index:'EURIBOR',bank:'ECB',scope:'FACILITY',tenor:'3M',spreadBps:195,maturity:'2029-10-26',
    hypothesis:'Toets of de rentelast van de faciliteit tot oktober 2029 na herziening meebeweegt met driemaands Euribor, gecorrigeerd voor aflossingen.',
    cues:[[189,'Euro 500.000','26 ottobre 2029',"1,950 punti in più dell'Euribor 3 mesi"]]},
  OMG:{index:'EURIBOR',bank:'ECB',scope:'GROUP_SNAPSHOT',asOf:'2025-12-31',approxFloatingPct:70,
    hypothesis:'Toets of de rentelast ten opzichte van de gemiddelde bankschuld stijgt na hogere Euribor. Controleer de actuele schuldsamenstelling.',
    cues:[[34,'Euribor 6 mesi','Euribor 3 mesi'],[57,'31 dicembre 2025','indebitamento a tasso variabile','circa il 70%']]},
  CTUS:{index:'SOFR',bank:'FED',scope:'CREDIT_FACILITIES',fixedPct:39,floatingPct:61,
    hypothesis:'Vergelijk de USD-rentelasten op variabele faciliteiten met SOFR na correctie voor looptijd en afdekking.',
    cues:[[24,'Secured Overnight Financing Rate','39% fixed and 61% floating']]},
  OUTLT:{index:'NIBOR',bank:'NB',scope:'CREDIT_FACILITY',tenor:'1W',
    sensitivity:{asOf:'2025-12-31',shockBps:100,annualExpenseNokApprox:5800000},
    hypothesis:'Toets bij gelijkblijvende kredietopname of de rentelast met eenweeks NIBOR stijgt. Behandel de historische gevoeligheid als scenario.',
    cues:[[83,'1 percentage point increase','31 December 2025','approximately NOK 5,800 thousand'],[95,'1-week NIBOR plus a margin']]},
  VLCC:{index:null,bank:null,scope:'INTEREST_FREE_SNAPSHOT',asOf:'2026-03-09',
    hypothesis:'Onderzoek nieuwe externe financieringsvoorwaarden afzonderlijk. De onderzochte TML-leningen droegen op de balansdatum geen rente.',
    cues:[[112,'9 March 2026','TML','23,254,983'],[113,'repayable on demand and do not carry any interest'],[7,'ability to raise debt financing']]},
  HEDER:{index:'NIBOR',bank:'NB',scope:'BANK_MARGIN',mortgageNoticeWeeks:6,
    hypothesis:'Toets of stijgende financieringskosten tijdelijk de netto rentemarge drukken voordat hypotheekrentes worden aangepast.',
    cues:[[31,"six weeks' notice",'compressing margins'],[71,'Norwegian Interbank Offered Rate (NIBOR)']]}
};
export function extract(symbol,pages){
  const {cues,...terms}=cases[symbol];
  for(const [page,...phrases] of cues) if(!phrases.every(s=>pages[page-1]?.includes(s))) throw Error('FINANCING_TERMS '+symbol);
  return {...terms,pages:cues.map(c=>c[0]),hedgingVerified:false,currentBalanceVerified:false};
}
export async function build(dir){
  const {results}=JSON.parse(await readFile('research/admission/2026-12-13/placement-documents.json'));
  const rows=[];
  for(const r of results){
    const {symbol,mic,isin,documentDate,publishedAt,start,source,reference}=r;
    const sources=[];
    const raw=await evidence(dir,symbol+'.pdf',source.url,sources);
    if(sources[0].sha256!==source.sha256) throw Error('FINANCING_HASH');
    const pages=execFileSync('pdftotext',['-layout','-','-'],{input:raw,encoding:'utf8',maxBuffer:16000000})
      .split('\f').map(p=>p.replace(/\s+/g,' ').trim());
    inspect(r,pages);
    rows.push({symbol,mic,isin,start,source,documentDate,publishedAt,reference,...extract(symbol,pages)});
  }
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,rows};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
