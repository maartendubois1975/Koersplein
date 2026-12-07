import {createHash} from 'node:crypto';
import {decodeEuronextBody,parseEuronextHistoryRows,parseEuronextQuoteHeader} from './providers/euronext-live.mjs';
import {checkedForwardArchive,sealForwardArchive} from './candidate-forward-archive.mjs';

const market='XOSL',session='2026-12-03',isin='NO0013536151',symbol='KOG',currency='NOK';
const key=isin+'-'+market, root='https://live.euronext.com/en/ajax/';
const historyUrl=root+'getHistoricalPricePopup/'+key,quoteUrl=root+'getDetailedQuote/'+key;
const corroborationUrl='https://stockanalysis.com/quote/osl/KOG/history/';
const hash=x=>createHash('sha256').update(x).digest('hex');
const bad=reason=>{throw Error('OSLO_KOG_'+reason);};
const cells=html=>[...html.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m=>m[1].replace(/<[^>]*>/g,'').trim());
const rows=html=>[...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>cells(m[1]));
const agreed=(a,b)=>a>0&&Number.isFinite(a)&&a===b;

// A separate published quote table corroborates only the exchange's two
// values. It cannot grant rights or certify the tape, volume or a chart.
export function projectOsloKogPriceConfirmation({base,catalogRaw,history,quote,corroboration}){
 const catalogSha256=hash(catalogRaw),catalog=JSON.parse(catalogRaw);
 const entry=catalog.shares?.find(x=>x.isin===isin&&x.primaryMic===market&&x.symbol===symbol&&x.currency===currency);
 if(!entry||catalog.mic!==market||base?.scope!=='CANDIDATE_DAILY_REVIEW'||base?.market!==market||base?.session!==session||
    base.catalogSha256!==catalogSha256||base.review?.publicationApproved!==false||
    !base.review.unresolved.some(x=>x.isin===isin&&x.mic===market&&x.symbol===symbol&&x.reasonCode==='CANDIDATE_TRADE_DEFINITION_REVIEW_REQUIRED'))bad('CONTEXT');
 checkedForwardArchive(base.forwardArchive,market,session,catalogSha256);
 for(const [rec,url]of [[history,historyUrl],[quote,quoteUrl],[corroboration,corroborationUrl]]){
  if(rec?.sourceUrl!==url||typeof rec.raw!=='string'||!Number.isFinite(Date.parse(rec.retrievedAt))||Date.parse(rec.retrievedAt)<Date.parse(session)||hash(rec.raw)!==rec.sourceSha256)bad('SOURCE');
 }
 if(history.request?.adjusted!=='N'||history.request.startDate!==session||history.request.endDate!==session)bad('PRICE_BASIS');
 const identity=parseEuronextQuoteHeader(decodeEuronextBody(quote.raw),{isin,mic:market,currency});
 if(!identity.identityMatch||identity.currency!==currency)bad('IDENTITY');
 const official=parseEuronextHistoryRows(decodeEuronextBody(history.raw)).filter(x=>x.date===session);
 const table=rows(corroboration.raw);
 if(!corroboration.raw.includes('Kongsberg Gruppen ASA (OSL:KOG)')||!corroboration.raw.includes('Currency is NOK'))bad('CORROBORATION_IDENTITY');
 const header=table.find(x=>x.slice(0,5).join('|')==='Date|Open|High|Low|Close');
 const reference=table.filter(x=>x[0]==='Dec 3, 2026');
 if(official.length!==1||reference.length!==1||!header||!(official[0].volume>0)||
    !agreed(official[0].open,Number(reference[0][1]))||!agreed(official[0].close,Number(reference[0][4])))bad('PRICE_CONFLICT');
 const provenance={
  tapeCsvSha256:base.review.provenance.tapeCsvSha256,
  originalReviewPayloadSha256:base.forwardArchive.payloadSha256,
  method:'OFFICIAL_UNADJUSTED_OPEN_CLOSE_CORROBORATED_BY_PUBLISHED_SAME_VENUE_TABLE',
  sources:[history,quote,corroboration].map(({sourceUrl,sourceSha256,retrievedAt})=>({sourceUrl,sourceSha256,retrievedAt})),
  volumeVerified:false, tradeDefinitionResolved:false,
 };
 const listing={isin,mic:market,symbol,sourceSha256:history.sourceSha256};
 const payload={schemaVersion:1,market,session,adjusted:false,provenance,rows:[
  {...listing,currency,status:'SESSION_UNVERIFIED',volume:null,open:official[0].open,close:official[0].close,
   closeType:'EXCHANGE_SESSION_CLOSE',priceVerification:provenance.method,volumeStatus:'UNVERIFIED'}]};
 return {schemaVersion:1,scope:'CANDIDATE_CONFIRMED_PRICES_VOLUME_UNVERIFIED',market,session,catalogSha256,
   observedOn:history.retrievedAt.slice(0,10),publicationApproved:false,provenance,listings:[listing],
   forwardArchive:sealForwardArchive(payload,catalogSha256)};
}
