import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { evidence } from './athens-predecessors.mjs';

const cues={
  TLM:[115,'prezzi delle materie prime che possono impattare i costi di produzione'],
  ALMS:[23,'incrementi dei costi energetici'],
  OMG:[62,'agenzia pubblicitaria Jack Blutharsky'],
  CTUS:[12,'bunker prices may adversely affect'],
  OUTLT:[17,'changes in consumer demand'],
  VLCC:[7,'changes in interest rates'],
  HEDER:[13,'changes in interest rates may adversely affect']
};
export function inspect(record,pages) {
  const {symbol,isin,mic,start}=record;
  const [page,cue]=cues[symbol];
  const idPages=pages.flatMap((s,i)=>s.includes(isin)?[i+1]:[]);
  if (!idPages.length || !pages[page-1]?.toLowerCase().includes(cue.toLowerCase())) throw Error('DOCUMENT_ID_OR_TOPIC '+symbol);
  const local=new Intl.DateTimeFormat(mic==='EXGM'?'it-IT':'en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(start));
  const datePage=pages.findIndex(s=>new RegExp('(?:inizio delle negoziazioni|trading in the Shares commences|start trading).{0,150}'+local,'i').test(s));
  if (datePage<0 && symbol!=='ALMS') throw Error('DOCUMENT_START '+symbol);
  return {idPages,expectedStartPage:datePage<0?null:datePage+1,topicPage:page,
    evidenceScope:symbol==='OMG'?'BUSINESS_ACTIVITY_ONLY':'RISK_CHANNEL_ONLY',effectVerified:false};
}
export async function build(dir){
  const read=async file=>JSON.parse(await readFile('research/admission/2026-12-13/'+file+'.json'));
  const {records}=await read('placement-register');
  const {comparisons}=await read('placement-context');
  const results=[];
  for(const r of records){
    const {symbol,isin,mic,start,documentUrl,documentDate}=r;
    const item=comparisons.find(x=>x.symbol===symbol && x.isin===isin && x.mic===mic);
    const sources=[];
    const raw=await evidence(dir,symbol+'.pdf',documentUrl,sources);
    if(!raw.subarray(0,5).equals(Buffer.from('%PDF-'))) throw Error('DOCUMENT_FORMAT');
    const text=execFileSync('pdftotext',['-layout',join(dir,symbol+'.pdf'),'-'],{encoding:'utf8',maxBuffer:16000000});
    const pages=text.split('\f').map(p=>p.replace(/\s+/g,' ').trim());
    results.push({symbol,isin,mic,start,documentDate,publishedAt:null,source:sources[0],
      ...inspect(r,pages),hypothesis:item.hypothesis,reference:item.reference});
  }
  return {retrospectiveOnly:true,publicationApproved:false,modelInput:false,results};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
