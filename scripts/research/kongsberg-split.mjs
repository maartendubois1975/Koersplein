import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {evidence} from './athens-predecessors.mjs';
import {timeline} from './segment-year.mjs';

const root='https://www.kongsberg.com/globalassets/kongsberg/5.-investor-relations/6.-general-meetings/documents-gm/2025/eng-2025/';
const files=[
  ['minutes-agm-kongsberg-gruppen-asa-2025.pdf','b719a1c46e790c670a69ed29deb220ec76e6a6f534bb86749a98d29fa34c1459'],
  ['articles-of-association-kongsberg-gruppen-asa-per-4-june-2025.pdf','9b37a34f63a9a11dbf7fe6dd7848a92a02edf800ee60a4473d40fa44881f68ae']
];
export function check(r,minutes,articles){
  const old=r.predecessor;
  if(r.lei!=='5967007LIEEXZXJ9HK73'||r.mic!=='XOSL'||r.isin!=='NO0013536151'||r.start!=='2025-06-03'||
     old?.isin!=='NO0003043309'||old.end!=='2025-06-02') throw Error('SPLIT_SCOPE');
  if(!minutes.includes('7 May 2025')||!minutes.includes('SPLIT OF THE KONGSBERG SHARE 1:5')||
     !minutes.includes('The General Meeting adopted the following resolution:')||
     !minutes.includes('NOK 1.25 will be splitted into 5 shares, each with a nominal value of NOK 0.25')||
     !minutes.includes('4 June 2025 (owner registration date)')||
     ![minutes,articles].every(s=>s.includes('879,609,245 shares')&&s.includes('219,902,311.25')&&s.includes('nominal value of NOK 0.25')))
    throw Error('SPLIT_TERMS');
  const dates=timeline([],r.mic,'2025-01-01',r.start).sessions.map(x=>x.date);
  if(dates.at(-2)!==old.end||dates.at(-1)!==r.start||dates.length-1!==r.counts.BEFORE_ISIN) throw Error('SPLIT_CALENDAR');
  return {symbol:r.symbol,lei:r.lei,mic:r.mic,oldIsin:old.isin,newIsin:r.isin,
    resolutionDate:'2025-05-07',oldRegistrationEnd:old.end,newRegistrationStart:r.start,
    ownerRecordDate:'2025-06-04',ratio:{old:1,new:5},nominalOre:{old:125,new:25},
    sharesAfter:879609245,capitalOre:21990231125,publicationTime:null,
    quarantinedSessions:dates.slice(0,-1),priceBasisVerified:false,mergeAllowed:false};
}
export async function build(dir){
  const {rows}=JSON.parse(await readFile('research/admission/2026-12-14/reference-identity.json'));
  const r=rows.find(x=>x.symbol==='KOG');
  const sources=[],texts=[];
  for(const [name,digest] of files){
    const pdf=await evidence(dir,name,root+name,sources);
    if(sources.at(-1).sha256!==digest) throw Error('DOCUMENT_REVISION');
    texts.push(execFileSync('pdftotext',['-','-'],{input:pdf,encoding:'utf8'}).replace(/\s+/g,' '));
  }
  return {retrospectiveOnly:true,modelInput:false,publicationApproved:false,sources,firds:r.sources,...check(r,...texts)};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(await build(process.argv[2]),null,2));
