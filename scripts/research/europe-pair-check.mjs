// Offline reconciliation. Never use a trade or a candidate row as an official bar.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {dailyState,listingIdentity} from '../../daily-session-view.mjs';
import {loadCompanyCatalog} from '../history/company-register.mjs';
import {candidateReviewContext,publicCandidateReview} from '../history/archive-candidate-session-reviews.mjs';
import {europeWindow,inspectDay} from './europe-session-window.mjs';
import {marketWindow} from './selection-sessions.mjs';
import {verifyBar,digest} from './verify-session-history.mjs';

function optional(file){
  try{return JSON.parse(readFileSync(file,'utf8'));}
  catch(error){if(error.code!=='ENOENT') throw error;return null;}
}

export function reconcile(catalog,date,snapshot,history){
  if(snapshot) inspectDay(catalog,date,snapshot);
  const seen=new Set();
  const details=catalog.shares.map(share=>{
    const id=listingIdentity(share,catalog.mic,date);
    if(!/^[A-Z0-9]{4}:[A-Z0-9]{12}$/.test(id.storageKey)||seen.has(id.storageKey))
      throw Error('PAIR_IDENTITY');
    seen.add(id.storageKey);
    const row=snapshot?dailyState(snapshot,share,catalog.mic):null;
    const archive=history(id.storageKey);
    let status=verifyBar(id,row,archive,date);
    if(!snapshot&&status==='MISSING') status='MISSING_FILE';
    if(status==='VERIFIED'&&share.currency&&share.currency!==archive.instrument.currency)
      status='CURRENCY_CONFLICT';
    return {market:catalog.mic,date,listing:id.storageKey,symbol:id.symbol,status};
  });
  const counts=Object.fromEntries(Object.entries(Object.groupBy(details,x=>x.status))
    .map(([status,items])=>[status,items.length]));
  return {counts,details};
}

async function candidate(mic,date){
  const file=optional('research/admission/daily/'+date+'/'+mic+'.json');
  if(!file) return 'NO_REVIEW';
  const {catalog,catalogSha256}=await candidateReviewContext(mic,date);
  if(file.scope!=='CANDIDATE_DAILY_REVIEW'||file.market!==mic||file.session!==date||
     file.companies!==catalog.shares.length||file.catalogSha256!==catalogSha256)
    throw Error('CANDIDATE_CONTEXT');
  const review=publicCandidateReview({...file.review,catalogSha256},catalog,date,catalogSha256);
  return review.status==='BLOCKED'?'BLOCKED':review.status;
}

export async function checkEurope(now){
  const markets={},details=[];
  for(const window of await europeWindow(now)){
    const {mic,dates}=window;
    if(markets[mic]) throw Error('DUPLICATE_MARKET');
    if(!dates){markets[mic]={calendar:window.blocked,sessions:[]};continue;}
    const plan=marketWindow(mic,now);
    if(JSON.stringify(plan.sessions.map(x=>x.session))!==JSON.stringify(dates))
      throw Error('SESSION_DRIFT');
    const catalog=window.days?await loadCompanyCatalog(mic):null;
    const sessions=[];
    for(const {session,products} of plan.sessions){
      const entry={session,productsReviewed:products.length,
        archiveRightsConfirmed:products.filter(p=>!p.missingForArchive.length).map(p=>p.product)};
      if(catalog){
        const snapshot=optional('data/daily-sessions/'+mic+'/'+session+'.json');
        const result=reconcile(catalog,session,snapshot,key=>optional('data/history/'+key+'.json'));
        entry.counts=result.counts;
        details.push(...result.details);
      }else if(['XMIL','XOSL'].includes(mic)) entry.candidate=await candidate(mic,session);
      sessions.push(entry);
    }
    markets[mic]={calendar:plan.calendar,operationalRegister:!!catalog,sessions};
  }
  return {summary:{scope:'OFFLINE_CHECK',collectionAuthorized:false,publicationApproved:false,
    newPairs:0,markets,detailsSha256:digest(details)},details};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await checkEurope(new Date());
  console.log(JSON.stringify(process.argv.includes('--details')?result.details:result.summary,null,2));
}
