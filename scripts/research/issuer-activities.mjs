import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {digest} from './verify-session-history.mjs';

// Only reviewed issuer declarations can supplement a matching LSE admission.
const dates=['2026-12-18','2026-12-19','2026-12-20'];
const batches=file=>dates.flatMap(date=>JSON.parse(readFileSync(new URL(
  '../../research/admission/'+date+'/'+file+'.json',import.meta.url))).map(item=>{
    if(file==='issuer-pages'&&item.observed!==date) throw Error('BATCH_DATE');
    return {...item,observed:date};
  }));
const declarations=batches('aim-declarations');
export const issuerPages=()=>batches('issuer-pages');
const observationKey=p=>JSON.stringify([p.market,p.isin,p.unit,p.observed]);
const observations=new Map();
for(const page of issuerPages()){
  const key=observationKey(page);
  if(observations.has(key)) throw Error('AMBIGUOUS_OBSERVATION');
  observations.set(key,page);
}
function validDate(value){
  return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
    Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
}

// Only a lower bound for venue research. This does not certify historical continuity.
export function confirmedAim(row,proof,session=proof?.observed){
  const p=proof?.primary;
  if(!p||proof.tradingVenue||proof.secondary||row.market!=='XLON'||row.segment!=='AIM'||row.symbol!==p.symbol||
    p.market!=='AIM'||!/^https:\/\//.test(p.url)||!/^[a-f0-9]{64}$/.test(p.sha256)) return false;
  if(!validDate(session)||!validDate(proof.observed)||session>proof.observed||
     !Array.isArray(row.after)||row.after.length!==1||row.isin!==proof.isin||
     row.unit!==proof.unit||row.after[0]!==proof.lei||row.symbol!==proof.symbol||
     row.market!==proof.market) return false;
  const start=p.effectiveFrom===undefined?proof.observed:p.effectiveFrom;
  if(!validDate(start)||session<start) return false;
  const matches=declarations.filter(d=>d.isin===row.isin&&d.lei===row.after[0]&&
    d.observed===proof.observed&&d.unit===row.unit&&d.market===p.market&&d.symbol===p.symbol);
  return matches.length===1&&['url','sha256','basis','effectiveFrom'].every(k=>matches[0][k]===p[k]);
}

const changes=JSON.parse(readFileSync(new URL(
  '../../research/admission/2026-12-18/uk-name-changes.json',import.meta.url)));
export function verifiedRename(row,proof,records=changes){
  const matches=records.filter(c=>c.isin===row.isin&&c.lei===row.after[0]&&
    c.symbol===row.symbol&&c.previous===row.legalName&&c.current===row.name);
  if(matches.length!==1||!proof||!confirmedAim(row,proof)) return false;
  const c=matches[0];
  return /^[0-9]{8}$/.test(c.number)&&c.url==='https://find-and-update.company-information.service.gov.uk/company/'+c.number&&
    /^[a-f0-9]{64}$/.test(c.sha256)&&c.observed===proof.observed&&
    /^2026-\d\d-\d\d$/.test(c.previousUntil)&&c.previousUntil<='2026-11-30'&&
    c.declarationSha256===proof.primary.sha256&&proof.primary.basis.endsWith('company '+c.number);
}

// The LSE SHRS category includes preference and non-voting lines.
export function rightsReview(name){
  if(/\b(?:PRF|PFD|PREF|PREFERENCE|CNV|CONVERTIBLE)\b/i.test(name)) return 'PREFERENCE_OR_CONVERTIBLE';
  if(/\b(?:NON[ .-]?V(?:OTING)?|NV)\b/i.test(name)) return 'NON_VOTING';
  return null;
}

const exclusions=new Map([
  ['Closed-ended investment funds','FUND'],
  ['Equity shares (shell companies)','SHELL'],
  ['Equity shares (international commercial companies secondary listing)','SECONDARY'],
  ['Debt and debt-like securities','DEBT'],
  ['Non-equity shares and non-voting equity shares','OTHER_RIGHTS']
]);
const allowed=new Set(['Equity shares (commercial companies)','Equity shares (transition)']);
const key=(isin,symbol,unit,market)=>JSON.stringify([isin,symbol,unit,market]);
// One issuer can have several share classes. Keep each listing decision independent.
export function segmentCoverage(rows){
  return Object.entries(Object.groupBy(rows,r=>r.segment)).map(([segment,list])=>{
    const operating=list.filter(r=>r.proof?.kind==='ACTIVITY');
    // Include unresolved identity and category holds, even before activity review.
    const tasks=Object.fromEntries(Object.entries(Object.groupBy(list,r=>r.next))
      .map(([task,items])=>[task,items.length]));
    return {segment,tasks,lines:list.length,rightsFlags:list.filter(r=>r.rights).length,activityLines:operating.length,
      activityIssuers:new Set(operating.map(r=>r.proof.lei)).size,
      investmentLines:list.filter(r=>r.proof?.kind==='INVESTMENT').length,
      awaitingActivityAndPrimary:list.filter(r=>r.next==='VERIFY_ACTIVITY_AND_PRIMARY').length,
      awaitingPrimary:list.filter(r=>r.next==='CHECK_PRIMARY').length,
      awaitingDailySource:list.filter(r=>r.next==='CHECK_DAILY_SOURCE').length};
  });
}

export function review(rows,shares,proofs){
  const index=Object.groupBy(shares,r=>key(r.ISIN,r.TIDM.trim(),r['Trading Currency'],r['LSE Market'].trim()));
  const seen=new Set();
  const owners=new Map();
  for(const proof of proofs){
    const source=JSON.stringify([proof.url,proof.sha256]);
    if(owners.has(source)&&owners.get(source)!==proof.lei) throw Error('SHARED_ISSUER_SOURCE');
    owners.set(source,proof.lei);
  }
  const result=rows.map(r=>{
    let category=null,hold=null,rights=null;
    if(r.market==='XLON'){
      const lines=index[key(r.isin,r.symbol,r.unit,r.segment)]??[];
      if(lines.length!==1||lines[0]['Issuer Name'].trim()!==r.name) hold='LINE_REVIEW';
      else {
        category=lines[0]['FCA Listing Category'];
        rights=rightsReview(lines[0]['Instrument Name']);
        hold=exclusions.get(category)??(allowed.has(category)||category===null&&r.segment==='AIM'?null:'CATEGORY_REVIEW');
      }
    }
    if(rights&&!hold&&r.next==='VERIFY_ACTIVITY_AND_PRIMARY') hold='CHECK_SHARE_RIGHTS';
    const proof=proofs.find(p=>p.isin===r.isin&&p.market===r.market&&p.unit===r.unit);
    if(proof){
      if(!dates.includes(proof.observed)||!observations.has(observationKey(proof))||r.after.length!==1||(r.lei!=null&&r.lei!==proof.lei)) throw Error('PROOF_MISMATCH');
      if(!['ACTIVITY','INVESTMENT','PUBLIC_MANDATE'].includes(proof.kind)||!proof.activity?.trim()||seen.has(proof)||!r.legalName||proof.legalName!==r.legalName||
        proof.lei!==r.after[0]||r.registry!=='REGISTRY_MATCH'||proof.symbol!==r.symbol||
        !/^https:\/\//.test(proof.url)||!(/^[a-f0-9]{64}$/).test(proof.sha256))
        throw Error('PROOF_MISMATCH');
      const recorded=observations.get(observationKey(proof));
      if(['kind','activity','url','sha256'].some(field=>recorded[field]!==proof[field]))
        throw Error('ACTIVITY_EVIDENCE_CHANGED');
      // A statement of trading on AIM does not prove exclusivity.
      if(proof.tradingVenue||recorded.tradingVenue){
        const v=proof.tradingVenue;
        if(!v||!recorded.tradingVenue||proof.primary||proof.secondary||
           ['market','symbol','admittedOn','url','sha256'].some(k=>v[k]!==recorded.tradingVenue[k])||
           (v.admittedOn!==undefined&&(!validDate(v.admittedOn)||v.admittedOn>proof.observed))||
           r.market!=='XLON'||r.segment!=='AIM'||v.market!==r.segment||
           v.symbol!==r.symbol||!v.symbol||!/^https:\/\//.test(v.url)||!/^[a-f0-9]{64}$/.test(v.sha256))
          throw Error('TRADING_VENUE_EVIDENCE');
        hold??='CHECK_EXCLUSIVITY';
      }
      if(recorded.secondary&&(!proof.secondary||["venue","symbol","url","sha256"].some(k=>recorded.secondary[k]!==proof.secondary[k])))
        throw Error("SECONDARY_EVIDENCE");
      if(proof.secondary){
        const {venue,symbol,url,sha256}=proof.secondary;
        if(!venue?.trim()||(symbol!==null&&!symbol?.trim())||!/^https:\/\//.test(url)||!(/^[a-f0-9]{64}$/).test(sha256))
          throw Error('SECONDARY_EVIDENCE');
        hold??='CHECK_SECONDARY_VENUE';
      }
      seen.add(proof);
      if(!hold&&proof.kind!=='ACTIVITY') hold=proof.kind;
    }
    const operating=proof?.kind==='ACTIVITY';
    const exclusive=operating&&confirmedAim(r,proof);
    if(!hold&&r.market==='XLON'&&r.next==='VERIFY_ACTIVITY_AND_PRIMARY'&&
       / (LTD|LIMITED)$/i.test(r.legalName)&&/ PLC$/i.test(r.name)&&!verifiedRename(r,proof))
      hold='CHECK_LEGAL_NAME';
    const next=hold??(r.next!=='VERIFY_ACTIVITY_AND_PRIMARY'?r.next:
      !operating?'VERIFY_ACTIVITY_AND_PRIMARY':exclusive?'CHECK_DAILY_SOURCE':'CHECK_PRIMARY');
    return {...r,previous:r.next,category,...(rights?{rights}:{}),proof:proof??null,next,admitted:false,storedPairs:0};
  });
  if(seen.size!==proofs.length) throw Error('UNBOUND_EVIDENCE');
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const read=p=>JSON.parse(readFileSync(p));
  const root='research/admission/2026-12-18/';
  const rows=read(process.argv[2]);
  if(digest(rows)!==read(root+'segment-issuers.json').detailsSha256) throw Error('SOURCE_CHANGED');
  const {shares}=JSON.parse(execFileSync('python3',['scripts/research/lse-reports.py',...process.argv.slice(3,5)],
    {maxBuffer:8000000}));
  const result=review(rows,shares,issuerPages());
  const counts=list=>Object.fromEntries(Object.entries(Object.groupBy(list,r=>r.next)).map(([k,v])=>[k,v.length]));
  const markets={};
  for(const [m,list] of Object.entries(Object.groupBy(result,r=>r.market))){
    const batch=list.filter(r=>r.previous==='VERIFY_ACTIVITY_AND_PRIMARY');
    markets[m]={segments:segmentCoverage(list),all:counts(list),previousCandidates:counts(batch),
      focus:counts(batch.filter(r=>r.recent||r.segment==='Sparks Shares'))};
  }
  console.log(JSON.stringify(process.argv.includes('--details')?result:{
    scope:'RESEARCH_ONLY',publicationApproved:false,storedPairs:0,markets,detailsSha256:digest(result)
  },null,2));
}
