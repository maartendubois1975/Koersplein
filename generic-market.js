import {calculatedDisplayPrices} from './calculated-price-view.mjs';
import {approvedMarkets,browserCatalog,browserMarkets,dailyRow,dailyState,dailyStateLabel,carriedDailyPrices,reviewedSessionClose,reviewedOpeningReference,validSessionDate,previousConfirmedBar} from './daily-session-view.mjs';
import {manifestResolver,validTradedBar,sessionChange,collectMarketWeek,lastCompletedAmsterdamWeek,verifiedNoTradeStatus} from './market-week-core.mjs?v=20261026xams-retry1';
const q=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parameters=new URLSearchParams(location.search),code=parameters.get('market');let shares=[],prices=new Map(),states=new Map(),market=null,amsterdamWeek=null,noTradesAudit=null,catalogPreview=false,sessionMissing=false,openingReviews=null,calculatedPolicy=null;
async function load(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
const fmt=(n,c)=>Number.isFinite(Number(n))?new Intl.NumberFormat('nl-NL',{style:'currency',currency:c||'EUR',maximumFractionDigits:Number(n)<0.01?8:4}).format(Number(n)):'—';

const fmtXams=n=>n===null||n===undefined||n===''?'—':fmt(n,'EUR');
// Amsterdam's historical reference week is a five-session table, not a latest-price
// snapshot. The same identity and OHLCV gates are used by the production audit.
function renderAmsterdamWeek(){
 const root=q('#share-groups');
 if(!amsterdamWeek){root.innerHTML='<p class="loading">Historische Amsterdamse handelsweek laden…</p>';return;}
 const dates=amsterdamWeek.dates;
 const totals=Object.fromEntries(dates.map(date=>[date,{valid:0,noTrades:0,invalid:0,stale:0,missing:0}]));
 const classify=(row,date)=>{
  if(row.bars.has(date))return 'valid';
  // An explicitly audited NO_TRADES day takes precedence over an invalid
  // zero-volume reference candle: the candle is NOT an executed trade.
  if(verifiedNoTradeStatus(noTradesAudit,row.share,'XAMS',date,dates))return 'noTrades';
  if(row.conflicts.some(c=>c.date===date))return 'invalid';
  if(row.lastStoredDate&&row.lastStoredDate<date&&!row.error)return 'stale';
  return 'missing';
 };
 for(const row of amsterdamWeek.rows)for(const date of dates)totals[date][classify(row,date)]++;
 const search=(q('#search')?.value||'').toLocaleLowerCase('nl');
 const rows=amsterdamWeek.rows.filter(({share:x})=>!search||[x.name,x.company,x.symbol,x.ticker,x.isin].some(v=>String(v||'').toLocaleLowerCase('nl').includes(search)));
 const total=Object.values(totals).reduce((a,b)=>{for(const k of Object.keys(a))a[k]+=b[k];return a;},{valid:0,noTrades:0,invalid:0,stale:0,missing:0});
 q('#market-meta').textContent='EUR · XAMS · '+dates[0]+' t/m '+dates.at(-1)+' (afgesloten) · '+total.valid+'/'+(amsterdamWeek.rows.length*dates.length)+' echte koersdagen';
 const summary='<p class="muted">Laatst afgesloten handelsweek. Geen handel is alleen vermeld met afzonderlijk gecontroleerd officieel bewijs. Onopgeloste dagen hebben geen fictieve openings- of slotkoers.</p>'+
 '<div class="table-wrap"><table><thead><tr><th>Datum</th><th>OHLCV</th><th>Geen handel</th><th>Ongeldig</th><th>Verouderd</th><th>Ontbreekt</th></tr></thead><tbody>'+
 dates.map(d=>'<tr><td>'+esc(d)+'</td><td>'+totals[d].valid+'</td><td>'+totals[d].noTrades+'</td><td>'+totals[d].invalid+'</td><td>'+totals[d].stale+'</td><td>'+totals[d].missing+'</td></tr>').join('')+
 '<tr><th>Totaal</th><th>'+total.valid+'</th><th>'+total.noTrades+'</th><th>'+total.invalid+'</th><th>'+total.stale+'</th><th>'+total.missing+'</th></tr></tbody></table></div>';
 const body=rows.flatMap(row=>dates.map(date=>{
  const x=row.share,bar=row.bars.get(date),type=classify(row,date),delta=bar?sessionChange(bar.open,bar.close):null;
  const label={valid:'Geldige koers',noTrades:'Geen handel (officieel)',invalid:'Ongeldige koers',stale:'Verouderde historie',missing:'Niet bevestigd'}[type];
  const change=delta?(delta.absolute>=0?'+':'')+delta.absolute.toFixed(2)+' EUR / '+(delta.percent>=0?'+':'')+delta.percent.toFixed(2)+'%':'—';
  return '<tr><td><a class="share-link" href="share.html?isin='+encodeURIComponent(x.isin||'')+'&mic=XAMS&symbol='+encodeURIComponent(x.symbol||x.ticker||'')+'">'+esc(x.name||x.company)+'</a></td><td>'+esc(x.symbol||x.ticker)+'</td><td>'+esc(x.isin)+'</td><td>'+esc(date)+'</td><td>'+fmtXams(bar?.open)+'</td><td>'+fmtXams(bar?.close)+'</td><td>'+esc(change)+'</td><td>'+esc(label)+'</td></tr>';
 })).join('');
 root.innerHTML='<section class="share-group"><header><div><p>Geverifieerde handelskoersen</p><h3>Amsterdam · vijf afgesloten handelsdagen</h3></div><span>'+rows.length+' aandelen</span></header>'+
 summary+'<div class="table-wrap"><table><thead><tr><th>Bedrijf</th><th>Ticker</th><th>ISIN</th><th>Handelsdatum</th><th>Opening</th><th>Slot</th><th>Verschil</th><th>Status</th></tr></thead><tbody>'+body+'</tbody></table></div></section>';
}
async function loadAmsterdamWeek(){
 const manifest=await load('data/amsterdam-history-manifest.json');
 // Failure to load the audited status must never be interpreted as no trading.
 try{noTradesAudit=await load('data/amsterdam-no-trades-2026-10-19-23.json');}catch{noTradesAudit=null;}
 const dates=lastCompletedAmsterdamWeek();
 amsterdamWeek=await collectMarketWeek({catalog:shares,manifest,apiBase:'https://local.invalid',mic:'XAMS',dates,concurrency:6,fetchImpl:async url=>{const id=decodeURIComponent(String(url).split('/').at(-1));const response=await fetch('data/history/'+encodeURIComponent(id)+'.json',{cache:'no-store'});return response;}});
 amsterdamWeek.dates=dates;
 render();
}
function renderCatalogPreview(rows){
 q('#share-groups').innerHTML='<section class="share-group"><header><div><h3>Bedrijvenregister</h3></div><span>'+rows.length+' aandelen</span></header><div class="table-wrap"><table><thead><tr><th>Bedrijf</th><th>Ticker</th><th>ISIN</th></tr></thead><tbody>'+rows.map(x=>'<tr><td><a class="share-link" href="share.html?isin='+encodeURIComponent(x.isin)+'&mic='+encodeURIComponent(x.primaryMic||x.mic||market.mic)+'&symbol='+encodeURIComponent(x.symbol||x.ticker)+'">'+esc(x.name||x.company)+'</a></td><td>'+esc(x.symbol||x.ticker)+'</td><td>'+esc(x.isin)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function render(){
 const search=(q('#search')?.value||'').toLocaleLowerCase('nl');
 const rows=shares.filter(x=>!search||[x.name,x.company,x.symbol,x.ticker,x.isin].some(v=>String(v||'').toLocaleLowerCase('nl').includes(search)));
 if(catalogPreview)return renderCatalogPreview(rows);
 if(market?.mic==='XAMS'&&new URLSearchParams(location.search).get('view')==='week')return renderAmsterdamWeek();
 q('#share-groups').innerHTML='<section class="share-group"><header><div><h3>Alle aandelen</h3></div><span>'+rows.length+' aandelen</span></header>'+
 '<div class="table-wrap"><table><thead><tr><th>Bedrijf</th><th>Ticker</th><th>ISIN</th><th>Handelsdatum</th><th>Opening</th><th>Slot</th><th>Verschil</th><th>Status</th></tr></thead><tbody>'+
 rows.map(x=>{
  const price=prices.get(x),state=states.get(x),carried=carriedDailyPrices(state);
  const reviewed=reviewedSessionClose(state);
  const reviewedOpening=reviewedOpeningReference(openingReviews,state,market.mic);
  const calculated=calculatedDisplayPrices(calculatedPolicy,state,market.mic,{open:price?.open??carried?.open??reviewedOpening?.open??null,close:price?.close??carried?.close??reviewed?.close??null,currency:x.currency||market.currency||'EUR'});
  const previous=price||carried||reviewed?null:previousConfirmedBar(state);
  const listing=state??x;
  const change=price?sessionChange(price.open,price.close):null;
  const diff=change?(change.absolute>=0?'+':'')+change.absolute.toFixed(2)+' '+esc(price.currency)+' / '+(change.percent>=0?'+':'')+change.percent.toFixed(2)+'%':'—';
  const date=price?.date||(carried||reviewed?state.date:previous?.date||state?.date)||'Geen geldige koers';
  const currency=price?.currency||x.currency||market.currency;
  const status=dailyStateLabel(state)+(calculated?' · '+calculated.label.toLowerCase():carried?' · '+carried.label.toLowerCase():reviewedOpening?' · '+reviewedOpening.label.toLowerCase()+' · '+reviewed.label.toLowerCase():reviewed?' · '+reviewed.label.toLowerCase():previous?' · laatst bevestigd slot':'');
  return '<tr><td><a class="share-link" href="share.html?isin='+encodeURIComponent(listing.isin||'')+
   '&mic='+encodeURIComponent(listing.primaryMic||listing.mic||market.mic)+'&symbol='+encodeURIComponent(listing.symbol||listing.ticker||'')+
   (parameters.has('date')?'&date='+encodeURIComponent(state?.date??''):'')+'">'+esc(x.name||x.company)+
   '</a></td><td>'+esc(x.symbol||x.ticker)+'</td><td>'+esc(x.isin||'—')+'</td><td>'+esc(date)+'</td><td>'+
   fmt(price?.open??carried?.open??reviewedOpening?.open??calculated?.open,currency)+'</td><td>'+fmt(price?.close??carried?.close??reviewed?.close??calculated?.close??previous?.close,currency)+'</td><td>'+diff+'</td><td>'+esc(status)+'</td></tr>';
 }).join('')+'</tbody></table></div></section>';
}
async function run(){const plan=await load('data/world-fill-plan.json');market=(await browserMarkets(plan.markets||[],load)).find(x=>x.code===code);if(!market)throw Error('Onbekende beurs');const d=await browserCatalog(market.mic,'data/euronext-'+market.code+'.json',load);shares=Array.isArray(d)?d:(d.shares||[]);catalogPreview=d.catalogPreview===true;document.title='Koersplein — '+market.name;q('#market-name').textContent=market.name;q('#market-country').textContent='Europa · '+market.country;q('#market-meta').textContent=(market.currency||'')+' · '+market.mic;q('#share-count').textContent=shares.length;render();if(catalogPreview){q('#market-meta').textContent=market.mic+' · Bedrijvenregister gecontroleerd · Koersdata in voorbereiding';return;}await (market.mic==='XAMS'&&new URLSearchParams(location.search).get('view')==='week'?loadAmsterdamWeek():approvedMarkets.has(market.mic)?loadDailyArchive():loadPrices())}
async function loadPrices(){const api='https://koersplein.maarten-dubois1975.workers.dev';const manifest=await load(api+'/api/history/manifest.json');const resolve=manifestResolver(manifest,market.mic);let i=0;await Promise.all(Array.from({length:8},async()=>{while(i<shares.length){const x=shares[i++],id=resolve(x);if(!id||!/^[A-Z0-9][A-Z0-9:-]{2,31}$/.test(id))continue;try{const h=await load(api+'/api/history/'+encodeURIComponent(id).replace(/%3A/gi,':'));if(String(h.instrument?.mic||'').toUpperCase()!==String(market.mic).toUpperCase()||String(h.instrument?.symbol||'').toUpperCase()!==String(x.symbol||x.ticker||'').toUpperCase())continue;const b=(h.bars||[]).filter(validTradedBar).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);if(b)prices.set(x,{...b,currency:h.instrument?.currency||market.currency});}catch{}}}));render()}
q('#search')?.addEventListener('input',()=>{if(!sessionMissing)render();});run().catch(e=>q('#share-groups').innerHTML='<p class="empty-state">Deze beurs kon niet worden geladen: '+esc(e.message)+'</p>');

async function loadDailyArchive(){
 const input=q('#session-date');
 if(input){
  input.hidden=false;
  input.addEventListener('change',()=>{
   const next=new URLSearchParams(location.search);
   if(input.value)next.set('date',input.value);else next.delete('date');
   location.search=next.toString();
  });
  const label=q('#session-date-label');if(label)label.hidden=false;
 }
 try{
  const requested=parameters.get('date');
  const latest=await load('data/daily-session-'+market.mic+'.json');
  if(input){input.max=latest.session;input.value=validSessionDate(requested)?requested:latest.session;}
  if(requested&&(!validSessionDate(requested)||requested>latest.session))throw Error('Kies een afgesloten beursdag');
  const snap=requested&&requested!==latest.session
   ? await load('data/daily-sessions/'+market.mic+'/'+requested+'.json')
   : latest;
  if(snap.market!==market.mic||snap.results.length!==shares.length||snap.session!==(requested??latest.session))throw Error('Dagkoersbestand onvolledig');
  if(['XAMS','XBRU','XPAR'].includes(market.mic)&&snap.session<='2026-12-02') {
   openingReviews=await load('data/approved-opening-reference-reviews.json').catch(()=>null);
  }
  calculatedPolicy=await load('data/user-calculated-display-prices.json').catch(()=>null);
  for(const share of shares){
   const listing=share.previousListing?{...share.previousListing,currentListing:share.currentListing}:share;
   states.set(share,dailyState(snap,listing,market.mic));
   const bar=dailyRow(snap,listing,market.mic);
   if(bar)prices.set(share,{...bar,currency:share.currency||market.currency});
  }
  const inactive=snap.counts?.NOT_LISTED||0;
  q('#market-meta').textContent=market.mic+' · Handelsdatum '+snap.session+' · '+prices.size+'/'+(shares.length-inactive)+' bevestigde koersen · '+(snap.counts?.NO_TRADES||0)+' geen handel · '+(snap.counts?.SESSION_UNVERIFIED||0)+' niet bevestigd'+(inactive?' · '+inactive+' beëindigde noteringen':'');
  render();
 }catch(error){
  sessionMissing=true;
  q('#market-meta').textContent='Dagkoersen niet beschikbaar';
  q('#share-groups').innerHTML='<p class="empty-state">'+(error.message==='HTTP 404'?'Voor deze datum staat geen beursdag in het archief.':esc(error.message))+'</p>';
 }
}
