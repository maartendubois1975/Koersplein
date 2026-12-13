import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const files = [
  ['2021','ueonldy1/annual-report-2021.pdf','c3b7c6429081821503b2d78b5da69fdf2289311a71a8ffa2727aab8b01147712',
    {232:['14.1799999741806','2,339,353,394','164,975,557','296,278,456','461,254,013'],
     233:['sixty (60) existing shares to one (1)','7,687,567'],
     66:['461,254,013','7,687,567','16,541,878','24,229,445','1,200,000,000','1,224,229,445']}],
  ['2022','pefpaq0j/annual-report-2022.pdf','c6fc59dc960d3f2d06524130f0ff09ed1216fb41346d4af1096441f119b8e5e5',
    {67:['01.12.2022','271,448,946','1,495,678,391']}],
  ['2023','3owlhadc/annual-report-2023_.pdf','27cce2213990550154fcfadd1a8d14b135ef4f8e95aaccb2ff523c8a32f2eb03',
    {266:['1,495,678,391','9,971,190','35,062,731','45,033,921'],267:['4,980,256','50,014,177']}],
  ['merger','tgphezrw/20240910_eng_announcement_admission-to-trading-of-new-shares.pdf',
    '5431932eba7109108aa22f38121c1ad37cc6a0447dc63c031b153c77c9eea9eb',
    {1:['10 September 2024','5,557,131','Pancreta Bank','expected on 12.09.2024'],2:['2,506,921','will be cancelled']}],
  ['credia','qkufeacx/20241014_eng_announcement-reverse-split_f.pdf',
    '9d12c5e3c8bce96f369fd6541115e2988e5b74a7a418e6f4e77a2150997a8d66',
    {1:['53,064,387','530,644','one hundred (100)','21.10.2024']}]
];

export async function verifySources(dir) {
  const sources = [];
  for (const [id,url,sha256,checks] of files) {
    const path = join(dir,id+'.pdf');
    const raw = await readFile(path);
    if (createHash('sha256').update(raw).digest('hex') !== sha256) throw Error('ATTICA_DOCUMENT '+id);
    const pages = execFileSync('pdftotext',['-layout','-','-'],{input:raw,encoding:'utf8',maxBuffer:8*1024*1024})
      .split('\f').map(p=>p.replace(/\s+/g,' '));
    for (const [p,terms] of Object.entries(checks)) {
      if (!terms.every(term=>pages[p-1]?.includes(term))) throw Error('ATTICA_PAGE '+id+' '+p);
    }
    sources.push({id,url:'https://www.crediabank.com/media/'+url,sha256,pages:Object.keys(checks).map(Number),
      observedAt:(await stat(path)).mtime.toISOString()});
  }
  return sources;
}

// Reported share counts take precedence over rounded ratios. No price adjustment.
export const stages = [
  {start:'2018-05-04', source:'2021', before:2339353394, ratio:'14.1799999741806', issued:164975557,
    changes:[['2018_RIGHTS','2021',296278456,0,461254013]]},
  {start:'2021-09-30', source:'2021', before:461254013, ratio:'60', issued:7687567,
    changes:[['2021_WARRANTS','2021',16541878,0,24229445],['2021_RIGHTS','2021',1200000000,0,1224229445],
      ['2022_WARRANTS','2022',271448946,0,1495678391]]},
  {start:'2023-03-13', source:'2023', before:1495678391, ratio:'150', issued:9971190,
    changes:[['2023_RIGHTS','2023',35062731,0,45033921],['2023_RESERVE','2023',4980256,0,50014177],
      ['2024_PANCRETA_ANNOUNCED','merger',5557131,2506921,53064387]]},
  {start:'2024-10-21', source:'credia', before:53064387, ratio:'100', issued:530644, changes:[]}
];

export function reconcile(rows, steps=stages) {
  const lines = rows.filter(r=>r.symbol==='CREDIA');
  if (lines.length!==4 || steps.length!==4) throw Error('ATTICA_COUNT');
  let balance;
  return steps.map(({start,source,before,ratio,issued,changes},i)=>{
    const line = lines[i];
    if (line.start!==start || line.mic!=='XATH' || (i && (lines[i-1].newIsin!==line.oldIsin || balance!==before)) ||
        (line.notice && (line.notice.issued!==issued || String(line.notice.oldShares)!==ratio || line.notice.newShares!==1)) ||
        (!i && Math.abs(before/issued-Number(ratio))>1e-10) || !(Number(ratio)>1) || Math.ceil(before/Number(ratio))!==issued) throw Error('ATTICA_TRANSITION '+start);
    balance = issued;
    const movements = changes.map(([event,source,added,cancelled,total])=>{
      if (![added,cancelled,total].every(n=>Number.isSafeInteger(n)&&n>=0) ||
          balance+added-cancelled!==total) throw Error('ATTICA_BALANCE '+event);
      balance=total;
      return {event,source,added,cancelled,total};
    });
    return {start,oldIsin:line.oldIsin,newIsin:line.newIsin,source,before,oldSharesPerNew:ratio,issued,movements,
      evidence:line.notice?'DATED_NOTICE':'RETROSPECTIVE_REPORT',lastTradingDate:line.notice?.lastTradingDate??null,
      availableAt:null,spliceAllowed:false,ipoEligible:false};
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {rows} = JSON.parse(await readFile('research/admission/2026-12-13/bank-actions.json'));
  console.log(JSON.stringify({retrospectiveOnly:true,modelInput:false,publicationApproved:false,
    sources:await verifySources(process.argv[2]),transitions:reconcile(rows)},null,2));
}
