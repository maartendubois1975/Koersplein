export const approvedMarkets=new Set();
let contractsPromise;
const loadContracts=load=>(contractsPromise??=load('data/company-register-contracts.json').catch(e=>{contractsPromise=null;throw e}));
export async function browserMarkets(legacy,load){
 const contracts=await loadContracts(load);
 const reviewed=Object.entries(contracts.markets).flatMap(([mic,contract])=>contract.navigation
  ? [{...contract.navigation,mic,id:contract.navigation.code,status:'available',state:'COMPLETE',sharesData:contract.file}]
  : []);
 const byMic=new Map(legacy.map(market=>[market.mic,market]));
 for(const [mic,contract] of Object.entries(contracts.catalogPreviews||{})){
  if(!contract.navigation)continue;
  byMic.set(mic,{...byMic.get(mic),...contract.navigation,mic,id:contract.navigation.code,
   status:'available',state:'CATALOG_PREVIEW',sharesData:contract.file});
 }
 for(const market of reviewed)byMic.set(market.mic,market);
 return [...byMic.values()];
}
export async function browserCatalog(mic,fallback,load){
 const contracts=await loadContracts(load);
 for(const key of Object.keys(contracts.markets))approvedMarkets.add(key);
 const contract=contracts.markets[mic]||contracts.catalogPreviews?.[mic];
 if(!contract)return load(fallback);
 const catalog=await load('data/'+contract.file);
 if(catalog.shares.length!==contract.expectedCount)throw Error('Bedrijvenregister onvolledig');
 if(!approvedMarkets.has(mic))return {...catalog,catalogPreview:true};
 const resolved=catalogWithListingEvents(catalog,(await load('data/instrument-events.json')).events);
 return {...resolved,shares:resolved.shares.map(share=>share.currentListing?.status==='VERIFIED_SUCCESSOR'?{...share,...listingIdentity(share,mic),primaryMic:listingIdentity(share,mic).mic,companyIsin:share.isin,previousListing:{...share,currentListing:undefined}}:share)};
}
export function catalogWithListingEvents(catalog,events){
 return {...catalog,shares:catalog.shares.map(share=>{
  const event=events?.find(e=>e.oldIsin===share.isin);
  if(event?.status==='DELISTED'){
   if(!validSessionDate(event.effectiveDate)||!validSessionDate(event.lastTradingDate)||event.lastTradingDate>=event.effectiveDate||
      event.mic!==(share.primaryMic||share.mic||catalog.mic)||event.symbol!==share.symbol||!event.sourceUrl)throw Error('Schrapping van notering niet geverifieerd');
   return {...share,listingEnd:{effectiveDate:event.effectiveDate,lastTradingDate:event.lastTradingDate,sourceUrl:event.sourceUrl}};
  }
  if(event?.successorStatus!=='VERIFIED_SUCCESSOR')return share;
  if(!validSessionDate(event.activeFromSession)||event.activeFromSession<event.effectiveDate||event.activeFromSession>event.successorVerifiedThrough)throw Error('Opvolgende notering is niet volledig geverifieerd');
  return {...share,currentListing:{status:event.successorStatus,isin:event.newIsin,mic:event.mic,symbol:event.symbol,effectiveDate:event.effectiveDate,activeFromSession:event.activeFromSession}};
 })};
}
export function listingIdentity(share,parentMic,session=new Date().toISOString().slice(0,10)){
 const active=share.currentListing?.status==='VERIFIED_SUCCESSOR'&&session>=share.currentListing.activeFromSession?share.currentListing:null;
 const mic=active?.mic||share.primaryMic||share.mic||parentMic,isin=active?.isin||share.isin,symbol=active?.symbol||share.symbol||share.ticker;
 return {isin,mic,symbol,name:share.name||share.company,storageKey:mic+':'+isin};
}
export function listingForRequest(share,parentMic,request){
 const selected=share.isin===request.isin?share:share.previousListing?.isin===request.isin?{...share.previousListing,historicalListing:true,successorListing:share.currentListing}:null;
 if(!selected)return null;
 if(request.mic&&String(selected.primaryMic||selected.mic||parentMic).toUpperCase()!==request.mic.toUpperCase())return null;
 if(request.symbol&&String(selected.symbol||selected.ticker).toUpperCase()!==request.symbol.toUpperCase())return null;
 return selected;
}
export function validSessionDate(date){
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T00:00:00Z'))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;
}
export function dailyHistoryPath(share,parentMic){return 'data/history/'+encodeURIComponent(listingIdentity(share,parentMic).storageKey)+'.json';}
function validDailyBar(bar){
 return validSessionDate(bar?.date)&&[bar.open,bar.high,bar.low,bar.close,bar.volume].every(x=>Number.isFinite(x)&&x>0)&&
  bar.high>=Math.max(bar.open,bar.close)&&bar.low<=Math.min(bar.open,bar.close)&&bar.high>=bar.low;
}
export function previousConfirmedBar(state){
 if(state?.status==='NOT_LISTED')return null;
 const bar=state?.lastConfirmedBar;
 return validDailyBar(bar)&&bar.date<state.date?bar:null;
}
export function carriedDailyPrices(state) {
 if (state?.status !== 'NO_TRADES' || !validSessionDate(state.date)) return null;
 const previous = previousConfirmedBar(state);
 const evidence = state.evidence;
 const reference = evidence?.date === state.date && Number.isFinite(evidence.referenceClose) && evidence.referenceClose > 0
  ? evidence.referenceClose : null;
 if (!previous && reference === null) return null;
 if (reference !== null && evidence.verification === 'OFFICIAL_ZERO_VOLUME_AND_DATED_TRADE_TAPE' &&
     validSessionDate(evidence.previousSession) && evidence.previousSession < state.date &&
     evidence.openingReference === reference) return { open: evidence.openingReference, close: reference,
       previousDate: null, label: 'Vorige slotreferentie als opening · officiële slotreferentie' };
 return {
  open: previous?.close ?? reference,
  close: reference ?? previous.close,
  previousDate: previous?.date ?? null,
  label: reference === null ? 'Opening en slot overgenomen' : 'Opening overgenomen · slotreferentie',
 };
}
export function reviewedSessionClose(state) {
 const record = state?.sourceClose;
 if (state?.status !== 'SESSION_UNVERIFIED' || !record || !validSessionDate(state.date) || record.date !== state.date ||
     record.isin !== state.isin || record.mic !== state.mic || !Number.isFinite(record.close) || record.close <= 0 ||
     !/^[a-f0-9]{64}$/.test(record.sourceSha256 ?? '') ||
     record.sourceUrl !== 'https://live.euronext.com/en/ajax/getHistoricalPricePopup/' + state.isin + '-' + state.mic) return null;
 if (record.kind === 'OFFICIAL_REFERENCE' && record.volume === 0) return { close: record.close, label: 'Officiële slotreferentie' };
 if (record.kind === 'OFFICIAL_CLOSING_VALUE' && Number.isFinite(record.volume) && record.volume > 0) return { close: record.close, label: 'Officiële slotwaarde · opening niet bevestigd' };
 return null;
}
// Historical display evidence is deliberately separate from executed
// candles and from the archived assessment of whether trading took place.
export function reviewedOpeningReference(reviews, state, market) {
 if (reviews?.schemaVersion !== 1 || reviews.scope !== 'HISTORICAL_DISPLAY_REFERENCE_ONLY' ||
     state?.sourceClose?.kind !== 'OFFICIAL_REFERENCE' || state.bar !== null) return null;
 const official = reviewedSessionClose(state);
 if (!official) return null;
 const candidates = reviews.results?.[market]?.[state.date];
 if (!Array.isArray(candidates)) return null;
 const exact = candidates.filter(r => r?.isin === state.isin && r.mic === state.mic && r.symbol === state.symbol);
 if (exact.length !== 1) return null;
 const row = exact[0], digest = /^[a-f0-9]{64}$/;
 if (row.date !== state.date || row.currency !== 'EUR' || !validSessionDate(row.previousSession) ||
     row.previousSession >= row.date || row.openingReference !== official.close ||
     row.officialSessionSourceSha256 !== state.sourceClose.sourceSha256 ||
     ![row.officialSeriesSha256, row.officialQuoteSha256, row.observationSha256].every(value => digest.test(value ?? ''))) return null;
 const fdbase = /^https:\/\/beurs\.fd\.nl\/noteringen\/\d+\/[a-z0-9-]+\/historie$/;
 const fd = row.basis === 'OFFICIAL_PRIOR_CLOSE_CORROBORATED_BY_FD_ZERO_VOLUME' && market === 'XAMS' &&
   fdbase.test(row.corroborationUrl) && digest.test(row.corroborationPageSha256 ?? '');
 const dated = row.basis === 'OFFICIAL_PRIOR_CLOSE_CORROBORATED_BY_DATED_PUBLIC_REFERENCE' && market === 'XPAR' &&
   row.corroborationUrl === 'https://www.abcbourse.com/cotation/' + state.symbol + 'p';
 const segment = { XAMS:'ams', XBRU:'ebr', XPAR:'epa' }[market];
 const auditedProvider = row.basis === 'OFFICIAL_PRIOR_CLOSE_CORROBORATED_BY_STOCKANALYSIS_ZERO_VOLUME' && segment &&
   row.corroborationUrl === 'https://stockanalysis.com/quote/' + segment + '/' + state.symbol + '/history/' &&
   digest.test(row.corroborationPageSha256 ?? '') && digest.test(row.corroborationIdentitySha256 ?? '');
 const zone = row.basis === 'OFFICIAL_PRIOR_CLOSE_CORROBORATED_BY_ZONEBOURSE_ZERO_VOLUME' &&
   ((market === 'XBRU' && state.isin === 'BE0974502347' && row.corroborationUrl === 'https://www.zonebourse.com/cours/action/FLORIDIENNE-S-A-203801159/') ||
    (market === 'XPAR' && state.isin === 'FR001401B5X2' && row.corroborationUrl === 'https://ch.zonebourse.com/cours/action/ACHETER-LOUER-FR-SA-56392/') ||
    (market === 'XPAR' && state.isin === 'FR001401BA75' && row.corroborationUrl === 'https://au.marketscreener.com/quote/stock/AGROGENERATION-6029503/quotes/'));
 const exchangeOnly = row.basis === 'OFFICIAL_PRIOR_ZERO_VOLUME_REFERENCE_ONLY' && market === 'XPAR' &&
   state.isin === 'IT0005613739' && state.mic === 'XMLI' && state.date >= '2026-11-13' && state.date <= '2026-12-01' &&
   row.corroborationUrl === 'https://live.euronext.com/en/product/equities/IT0005613739-XMLI';
 const split = row.basis === 'CORPORATE_ACTION_ADJUSTED_REFERENCE_ONLY' && market === 'XPAR' &&
   state.isin === 'FR001401B9V8' && state.mic === 'ALXP' && state.date === '2026-11-17' &&
   row.previousSession === '2026-11-16' && row.previousIsin === 'FR00140062B9' &&
   row.oldSharesPerNewShare === 3334 && Number.isFinite(row.previousUnadjustedClose) &&
   Math.abs(row.previousUnadjustedClose * row.oldSharesPerNewShare - row.openingReference) <= 1e-10 &&
   row.actionSourceUrl === 'https://www.toosla-bourse.com/informations-financieres/informations-reglementees?ID=ACTUS-0-100453' &&
   row.corroborationUrl === 'https://www.abcbourse.com/cotation/altoop?ocid=a2hs';
 const adjacent = row.basis === 'OFFICIAL_ADJACENT_SESSION_DISPLAY_REFERENCE' &&
   ['XAMS','XBRU','XPAR','XDUB','XLIS'].includes(market) && row.priceBasis === 'UNADJUSTED' && row.adjusted === 'N' &&
   row.sourceRequest?.adjusted === 'N' && row.sourceRequest.startDate <= row.previousSession && row.sourceRequest.endDate >= row.date &&
   row.quoteIdentityVerified === true && (row.quoteCurrency === row.currency || market === 'XPAR' &&
     row.quoteCurrency === null && row.currencyBasis === 'EXISTING_APPROVED_PARIS_EUR_DISPLAY') &&
   row.sourceUrl === state.sourceClose.sourceUrl && row.corroborationUrl === row.sourceUrl &&
   row.previousReference?.date === row.previousSession && row.previousReference.close === row.openingReference &&
   row.sessionReference?.date === row.date && row.sessionReference.close === official.close && row.sessionReference.volume === 0 &&
   [row.sessionReference.open,row.sessionReference.high,row.sessionReference.low].every(value => value === null) &&
   (validDailyBar(row.previousReference) || row.previousReference.volume === 0 &&
     [row.previousReference.open,row.previousReference.high,row.previousReference.low].every(value => value === null));
 if (!fd && !dated && !auditedProvider && !zone && !exchangeOnly && !split && !adjacent) return null;
 return { open: row.openingReference, label: split ? 'Openingsreferentie na aandelensamenvoeging' :
          exchangeOnly || adjacent ? 'Vorige officiële slotreferentie als opening' : 'Overgenomen openingsreferentie',
          sourceUrl: row.corroborationUrl };
}

export function dailyRow(snapshot,share,mic){
 if(!share||!validSessionDate(snapshot?.session)||snapshot.market!==mic)return null;
 const identity=listingIdentity(share,mic,snapshot.session);
 const row=snapshot?.results?.find(x=>x.isin===identity.isin&&x.symbol===identity.symbol&&x.mic===identity.mic);
 const b=row?.bar;
 if(row?.status!=='TRADED'||!validDailyBar(b)||b.date!==snapshot.session)return null;
 return b;
}
export function dailyState(snapshot,share,mic){
 if(!share||!validSessionDate(snapshot?.session)||snapshot.market!==mic)return null;
 const identity=listingIdentity(share,mic,snapshot.session);
 const row=snapshot.results?.find(r=>r.isin===identity.isin&&r.symbol===identity.symbol&&r.mic===identity.mic);
 if(!row)return null;
 return {...row,status:row.status==='TRADED'&&!dailyRow(snapshot,share,mic)?'SESSION_UNVERIFIED':row.status,date:snapshot.session};
}
export function dailyStateLabel(row){
 if(row?.status==='TRADED')return 'Geldige koers';
 if(row?.status==='NO_TRADES')return 'Geen handel (officieel)';
 if(row?.status==='MARKET_CLOSED')return 'Beurs gesloten';
 if(row?.status==='NOT_LISTED')return 'Notering beëindigd';
 if(row?.reasonCode==='IDENTITY_CHANGED')return 'ISIN gewijzigd — verificatie nodig';
 return 'Koers niet bevestigd';
}

// A retrospective status decision is not knowledge available on its trade date.
// Keep the original observation usable for an explicitly earlier as-of query.
export function sessionSnapshotAt(snapshot, asOf) {
 const cutoff=new Date(asOf).getTime();if(!Number.isFinite(cutoff))throw Error('INVALID_SESSION_EVIDENCE_AS_OF');
 let changed=false;
 const results=snapshot.results.map(row=>{
  if(row.evidence?.scope!=='RETROSPECTIVE_SESSION_STATUS_ONLY')return row;
  const known=Date.parse(row.evidence.knownAt);
  if(!Number.isFinite(known)||known>cutoff){
   if(!row.priorUnverifiedEvidence)throw Error('RETROSPECTIVE_SESSION_ORIGINAL_MISSING');
   changed=true;return row.priorUnverifiedEvidence;
  }
  return row;
 });
 if(!changed)return snapshot;
 const counts={};for(const row of results)counts[row.status]=(counts[row.status]??0)+1;
 return {...snapshot,results,counts};
}

export function historyAvailability(document, identity) {
 const key=identity.mic+':'+identity.isin;
 const row=document?.schemaVersion===1?document.instruments?.[key]:null;
 if(!row||row.isin!==identity.isin||row.mic!==identity.mic||row.symbol!==identity.symbol||
    !validSessionDate(document.reviewedOn)||!validSessionDate(row.historyWindow?.startDate)||
    !validSessionDate(row.historyWindow?.endDate)||row.historyWindow.startDate>row.historyWindow.endDate||
    row.historyWindow.endDate>document.reviewedOn||(row.lastTradeDateReported!=null&&
     (!validSessionDate(row.lastTradeDateReported)||row.lastTradeDateReported>document.reviewedOn))||
    !Number.isSafeInteger(row.completeOhlcv)||row.completeOhlcv<0)return null;
 return {reviewedOn:document.reviewedOn,lastTradeDateReported:row.lastTradeDateReported,
   historyWindow:row.historyWindow,completeOhlcv:row.completeOhlcv};
}

export function historyAvailabilityText(review) {
 if(!review||review.completeOhlcv!==0)return null;
 const lastTrade=review.lastTradeDateReported
  ? ' De beurs vermeldde '+review.lastTradeDateReported+' als laatste transactiedatum.'
  : ' De beurs vermeldde geen laatste transactiedatum.';
 return 'De beursbron leverde bij de controle van '+review.reviewedOn+' geen volledige koersdag voor '+
  review.historyWindow.startDate+' t/m '+review.historyWindow.endDate+'.'+lastTrade;
}
