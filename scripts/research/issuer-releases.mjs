import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {evidence} from './athens-predecessors.mjs';

const read=async n=>JSON.parse(await readFile('research/admission/'+n+'.json'));
const host='https://live.euronext.com';
const notices=[
  ['CTUS','12924388','686769','18 Nov 2026 07:30 CET','publication of Information Document','Information%20Document'],
  ['OUTLT','12923125','686260','12 Nov 2026 07:00 CET','Financial results for the third quarter of 2026','26Q3%20Report']
];
const pages=pdf=>execFileSync('pdftotext',['-layout','-','-'],{input:pdf,encoding:'utf8',maxBuffer:16000000})
  .split('\f').map(s=>s.replace(/\s+/g,' '));
export function notice(html,r,[symbol,node,message,stamp,title,needle]){
  if(r.symbol!==symbol||!html.includes('data-node-path="node/'+node+'" data-isin="'+r.isin+'"')||
    !html.includes(title)||!html.includes('https://newsweb.oslobors.no/message/'+message+'"')||
    !html.includes(stamp)) throw Error('NOTICE_SCOPE');
  const files=[...html.matchAll(/download href="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.includes(needle));
  const publishedAt=new Date(stamp.replace(' CET',' +0100')).toISOString();
  const day=publishedAt.slice(0,10).replaceAll('-','/');
  if(files.length!==1||!files[0].startsWith('/sites/default/files/company_press_releases/attachments_oslo/'+day+'/'+message+'_')||
    !files[0].endsWith('.pdf')) throw Error('NOTICE_FILE');
  return {publishedAt,url:host+files[0]};
}
export function telmes(text){
  if(!text[1].includes('TELMES S.P.A.')||!text[1].includes('30/06/2026')||
    !text[42].includes('rischi su interessi molto bassi')) throw Error('TELMES_SCOPE');
  const amount='([0-9.]+)';
  const row=text[3].match(new RegExp('debiti verso banche '+amount+' '+amount+
    " esigibili entro l'esercizio successivo "+amount+' '+amount+
    " esigibili oltre l'esercizio successivo "+amount+' '+amount));
  if(!row) throw Error('TELMES_TABLE');
  const [total,prior,current,priorCurrent,long,priorLong]=row.slice(1).map(s=>Number(s.replaceAll('.','')));
  if(total!==current+long||prior!==priorCurrent+priorLong||!text[26].includes('1.807.133')||prior!==1807132)
    throw Error('TELMES_BALANCE');
  return {currency:'EUR',asOf:'2026-06-30',bankDebt:total,current,long,previousYearEnd:prior,
    priorNoteDifference:1,change:total-prior,facilityRefinancingVerified:false,pages:[4,27,43]};
}
export async function build(dir){
  const {rows}=await read('2026-12-14/financing-evidence');
  const results=[];
  for(const spec of notices){
    const [symbol,node]=spec;
    const r=rows.find(x=>x.symbol===symbol);
    const sources=[];
    const html=await evidence(dir,node,host+'/ajax/nodeid/company-press-release/'+node,sources);
    const {url,publishedAt}=notice(html.toString(),r,spec);
    const pdf=await evidence(dir,node+'.pdf',url,sources);
    if(!pdf.toString('ascii',0,5).startsWith('%PDF-')||sources.some(s=>Date.parse(s.observedAt)<Date.parse(publishedAt))) throw Error('NOTICE_CAPTURE');
    const record={symbol,isin:r.isin,mic:r.mic,publishedAt,sources};
    if(symbol==='CTUS'){
      if(sources[1].sha256!==r.source.sha256||publishedAt.slice(0,10)<r.documentDate) throw Error('PLACEMENT_REVISION');
      results.push({...record,type:'PLACEMENT'});
    }else{
      const p=pages(pdf)[20];
      if(!['30 September 2026 Outlet Group Holding','Borrowings from credit institutions','487 932',
        'denominated in NOK','NOK 11.0 million in Q3 2026','NOK 30.8'].every(s=>p.includes(s))) throw Error('OUTLT_NOTE');
      results.push({...record,type:'QUARTER',asOf:'2026-09-30',currency:'NOK',bankDebt:487932000,
        quarterlyOverdraftInterestApprox:11000000,pages:[21]});
    }
  }
  const r=rows.find(x=>x.symbol==='TLM'),sources=[];
  const register=await read('2026-12-13/placement-register');
  const entry=register.records.find(x=>x.isin===r.isin&&x.mic===r.mic);
  const listing=await evidence(dir,'telmes-live.euronext.com',entry.source.url,sources);
  const ir=await evidence(dir,'ir','https://www.telmes-automation.com/investor-relations',sources);
  const url='https://irp.cdn-website.com/bee15aa2/files/uploaded/FASCICOLO+DI+BILANCIO+CONSOLIDATO+INTERMEDIO+1H26.pdf';
  if(sources[0].sha256!==entry.source.sha256||!listing.includes('www.telmes-automation.com')||!ir.includes(url)) throw Error('ISSUER_LINK');
  const pdf=await evidence(dir,'half.pdf',url,sources);
  results.push({symbol:r.symbol,isin:r.isin,mic:r.mic,type:'INTERIM',publishedAt:null,sources,...telmes(pages(pdf))});
  return {retrospectiveOnly:true,publicationApproved:false,modelInput:false,results};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
