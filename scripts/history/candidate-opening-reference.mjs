import {createHash} from 'node:crypto';
import {validSessionDate} from '../../daily-session-view.mjs';
import {previousCandidateSession,candidateReferencePrices} from './candidate-price-reference-core.mjs';
export {previousCandidateSession} from './candidate-price-reference-core.mjs';
import {decodeEuronextBody,parseEuronextHistoryRows,parseEuronextQuoteHeader} from './providers/euronext-live.mjs';
import {checkedForwardArchive,sealForwardArchive} from './candidate-forward-archive.mjs';
import {publicCandidateReview} from './archive-candidate-session-reviews.mjs';
const hash=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const digest=/^[a-f0-9]{64}$/;
export const candidateOpeningScope='CANDIDATE_PREVIOUS_CLOSE_OPENING_REFERENCES';
export function projectCandidateOpeningReference({market,session,share,noTradeProof,history,quote,now=new Date()}){
 const previous=previousCandidateSession(market,session),mic=share.primaryMic;
 if(noTradeProof?.isin!==share.isin||noTradeProof.mic!==mic||noTradeProof.symbol!==share.symbol||
    !digest.test(noTradeProof.quoteSha256??'')||!/^\d{4}-\d{2}-\d{2}$/.test(noTradeProof.lastTradeDate??'')||noTradeProof.lastTradeDate>=session)throw Error('CANDIDATE_OPENING_BASE_IDENTITY');
 if(history?.sourceUrl!=='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+share.isin+'-'+mic||
    quote?.sourceUrl!=='https://live.euronext.com/en/ajax/getDetailedQuote/'+share.isin+'-'+mic||
    history.request?.adjusted!=='N'||!validSessionDate(history.request.startDate)||!validSessionDate(history.request.endDate)||history.request.startDate>previous||history.request.endDate<session||
    typeof history.raw!=='string'||typeof quote.raw!=='string'||hash(history.raw)!==history.sourceSha256||hash(quote.raw)!==quote.sourceSha256||
    ![history.retrievedAt,quote.retrievedAt].every(t=>Number.isFinite(Date.parse(t))&&new Date(t)<=now))throw Error('CANDIDATE_OPENING_SOURCE');
 const parsed=parseEuronextHistoryRows(decodeEuronextBody(history.raw));
 if(JSON.stringify(parsed)!==JSON.stringify(history.rows))throw Error('CANDIDATE_OPENING_SOURCE_ROWS_CHANGED');
 const identity=parseEuronextQuoteHeader(decodeEuronextBody(quote.raw),{...share,mic});
 if(!identity.identityMatch||identity.currency!==share.currency)throw Error('CANDIDATE_OPENING_QUOTE_IDENTITY');
 const prices=candidateReferencePrices(market,session,parsed);
 if(!prices)throw Error('CANDIDATE_OPENING_REFERENCE_CONFLICT');
 const proof={market,session,previousSession:previous,isin:share.isin,mic,symbol:share.symbol,currency:share.currency,
  openingReference:prices.openingReference,closingReference:prices.closingReference,openType:'PREVIOUS_OFFICIAL_CLOSE_REFERENCE',closeType:'EXCHANGE_REFERENCE',
  executedOpeningVerified:false,priceBasis:'UNADJUSTED',sourceUrl:history.sourceUrl,sourceSha256:history.sourceSha256,
  quoteUrl:quote.sourceUrl,quoteSha256:quote.sourceSha256,baseNoTradeQuoteSha256:noTradeProof.quoteSha256,
  historyObservedAt:history.retrievedAt,quoteObservedAt:quote.retrievedAt};
 return {...proof,observationSha256:hash(proof)};
}
function publicProof({openingReference,closingReference,...proof}){return proof;}
export function buildCandidateOpeningReferences({catalog,catalogSha256,baseRaw,sources,now=new Date()}){
 if(!digest.test(catalogSha256??''))throw Error('CANDIDATE_OPENING_CATALOG_HASH');
 const base=JSON.parse(baseRaw),review=publicCandidateReview({...base.review,catalogSha256},catalog,base.session,catalogSha256);
 if(review.status!=='REVIEWED'||!Array.isArray(review.noTradeListings))throw Error('CANDIDATE_OPENING_BASE_REVIEW');
 const rows=[],unresolved=[];
 for(const noTradeProof of review.noTradeListings){const share=catalog.shares.find(s=>s.isin===noTradeProof.isin),source=sources.get(share.primaryMic+':'+share.isin);
  try{if(!source||source.error)throw Error(source?.error?'CANDIDATE_OPENING_SOURCE_UNAVAILABLE':'CANDIDATE_OPENING_SOURCE_MISSING');
   rows.push(projectCandidateOpeningReference({market:catalog.mic,session:base.session,share,noTradeProof,...source,now}));
  }catch(e){unresolved.push({isin:share.isin,mic:share.primaryMic,symbol:share.symbol,reason:/^CANDIDATE_OPENING_[A-Z_]+$/.test(e.message)?e.message:'CANDIDATE_OPENING_SOURCE_INVALID'});}
 }
 const payload={schemaVersion:1,scope:candidateOpeningScope,market:catalog.mic,session:base.session,publicationApproved:false,adjusted:false,baseReviewSha256:hash(baseRaw),rows};
 const result={schemaVersion:1,scope:candidateOpeningScope,market:catalog.mic,session:base.session,publicationApproved:false,catalogSha256,
  reviewedAt:now.toISOString(),baseReviewSha256:hash(baseRaw),listings:rows.map(publicProof),unresolved,
  forwardArchive:sealForwardArchive(payload,catalogSha256)};
 checkedCandidateOpeningReferences(result,{catalog,baseRaw,catalogSha256});return result;
}
export function checkedCandidateOpeningReferences(record,{catalog,baseRaw,catalogSha256}){
 const base=JSON.parse(baseRaw),review=publicCandidateReview({...base.review,catalogSha256:base.catalogSha256},catalog,base.session,catalogSha256);
 if(Object.keys(record??{}).some(k=>!['schemaVersion','scope','market','session','publicationApproved','catalogSha256','reviewedAt','baseReviewSha256','listings','unresolved','forwardArchive'].includes(k))||record?.schemaVersion!==1||record.scope!==candidateOpeningScope||record.publicationApproved!==false||record.market!==catalog.mic||
    record.session!==base.session||record.catalogSha256!==catalogSha256||record.baseReviewSha256!==hash(baseRaw)||
    !Number.isFinite(Date.parse(record.reviewedAt))||!Array.isArray(record.listings)||!Array.isArray(record.unresolved)||
    record.listings.length+record.unresolved.length!==(review.noTradeListings??[]).length)throw Error('CANDIDATE_OPENING_REPORT');
 if(record.unresolved.some(p=>Object.keys(p).some(k=>!['isin','mic','symbol','reason'].includes(k))||!/^CANDIDATE_OPENING_[A-Z_]+$/.test(p.reason??'')))throw Error('CANDIDATE_OPENING_REPORT_PROOF');
 const previous=previousCandidateSession(record.market,record.session),seen=new Set();
 for(const p of [...record.listings,...record.unresolved]){
  const key=p.mic+':'+p.isin,old=review.noTradeListings.find(r=>r.mic===p.mic&&r.isin===p.isin&&r.symbol===p.symbol);
  if(!old||seen.has(key))throw Error('CANDIDATE_OPENING_REPORT_IDENTITY');seen.add(key);
 }
 for(const p of record.listings){
  const old=review.noTradeListings.find(r=>r.isin===p.isin),share=catalog.shares.find(s=>s.isin===p.isin);
  if(p.market!==record.market||p.session!==record.session||p.previousSession!==previous||p.currency!==share.currency||
     p.baseNoTradeQuoteSha256!==old.quoteSha256||p.openType!=='PREVIOUS_OFFICIAL_CLOSE_REFERENCE'||p.closeType!=='EXCHANGE_REFERENCE'||
     p.executedOpeningVerified!==false||p.priceBasis!=='UNADJUSTED'||
     p.sourceUrl!=='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+p.isin+'-'+p.mic||
     p.quoteUrl!=='https://live.euronext.com/en/ajax/getDetailedQuote/'+p.isin+'-'+p.mic||
     ![p.sourceSha256,p.quoteSha256,p.observationSha256].every(x=>digest.test(x??''))||
     ![p.historyObservedAt,p.quoteObservedAt].every(t=>Number.isFinite(Date.parse(t))&&Date.parse(t)<=Date.parse(record.reviewedAt))||
     Object.keys(p).some(k=>!['market','session','previousSession','isin','mic','symbol','currency','openType','closeType','executedOpeningVerified','priceBasis','sourceUrl','sourceSha256','quoteUrl','quoteSha256','baseNoTradeQuoteSha256','historyObservedAt','quoteObservedAt','observationSha256'].includes(k)))throw Error('CANDIDATE_OPENING_REPORT_PROOF');
 }
 checkedForwardArchive(record.forwardArchive,record.market,record.session,catalogSha256);
 return {session:record.session,confirmedReferences:record.listings.length,unresolved:record.unresolved.length,listings:record.listings.map(({isin,mic,symbol})=>({isin,mic,symbol}))};
}
