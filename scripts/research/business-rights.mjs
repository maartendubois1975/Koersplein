import {groups} from './nasdaq-report-index.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {validSessionDate} from '../../daily-session-view.mjs';
import {europeAdmissionPlan} from '../history/europe-admission.mjs';
import {forwardArchiveEnabled,checkedForwardArchive,openForwardArchive} from '../history/candidate-forward-archive.mjs';

const read = file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url)));
const registry=read('data/market-source-registry.json').markets;
const ledger=read('research/admission/business-rights.json');
const segments={XAMS:'AMS',XBRU:'BRU',XDUB:'DUB',XLIS:'LIS',XMIL:'MIL',XOSL:'OSL',XPAR:'PAR'};
const delayed='https://marketdata.euronext.com/data-reporting-service/trades-file';
const privateUse=['automatedAccess','businessRetention'];
const rules={
  collect:['automatedAccess'], archive:privateUse,
  research:[...privateUse,'internalResearch'],
  model:[...privateUse,'internalResearch','modelUse'],
  sellForecasts:[...privateUse,'internalResearch','modelUse','commercialDerivedOutput'],
  displayQuotes:[...privateUse,'publicDisplay'],
  sellQuotes:[...privateUse,'publicDisplay','commercialRedistribution'],
  transfer:[...privateUse,'archiveTransfer','licenceAssignment']
};

// The unit of review is the market AND the exact product, never a provider-wide grant.
export function products() {
  const list=[];
  for(const [mic,market] of Object.entries(registry)) {
    for (const [group,config] of Object.entries(groups)) {
      if (config.markets.includes(mic)) list.push({mic,product:'NASDAQ_POST_'+group,
        source:group==='EQUITY'?'https://tradereports.nasdaq.com/shares/trade-reports/post-trade':
        'https://tradereports.nasdaq.com/baltic-trade-reports/equity/post-trade'});
    }
    if (mic==='XPRA') list.push({mic,product:'PSE_LIST',source:'https://www.pse.cz/en/market-data/statistics/official-price-list'});
    if (mic==='XPRA') list.push({mic,product:'PSE_PL',source:'https://ftp.pse.cz/results.ak/pl{yymmdd}.zip'});
    const day=europeAdmissionPlan.markets.find(m=>m.mic===mic)?.daySource;
    if (segments[mic]) list.push({mic,product:'DELAYED_EQUITIES',source:delayed+'/download/EQUITIES/CURRENT_TRADING_DAY/'+segments[mic]});
    if (day&&day!==delayed) list.push({mic,product:mic+':day',source:day});
    for(const mode of ['dailySources','historySources']) {
      const providers=new Set((market[mode]??[]).map(r=>r.provider));
      for(const source of providers) list.push({mic,product:mode+':'+source,source});
    }
    if (!list.some(r=>r.mic===mic)) list.push({mic,product:'UNRESOLVED',source:null});
  }
  return list;
}

// A document reference is not approval. Only reviewed entries in the versioned
// ledger are consulted by the preflight. Existing operational gates remain mandatory.
export function missingRights(route,action,session,asOf,grants) {
  if (!Object.hasOwn(rules,action)||!validSessionDate(session)||!validSessionDate(asOf)||session>asOf)
    throw Error('INVALID_RIGHTS_REQUEST');
  const scoped=grants.filter(g=>g.mic===route.mic&&g.product===route.product&&g.source===route.source);
  const matches=scoped.filter(g=>route.source&&g.mic===route.mic&&g.product===route.product&&
    route.source.startsWith('https://')&&g.source===route.source&&g.decision==='APPROVED'&&g.free===true&&
    g.holder==='Koersplein'&&typeof g.evidenceId==='string'&&g.evidenceId.trim()&&
    /^[a-f0-9]{64}$/.test(g.sha256)&&[g.from,g.until,g.reviewed,g.dataFrom,g.dataUntil].every(validSessionDate)&&
    g.reviewed<=asOf&&g.from<=asOf&&asOf<=g.until&&g.dataFrom<=session&&session<=g.dataUntil);
  // Never combine partial licences or assume which overlapping licence applies.
  return rules[action].filter(k=>scoped.length!==1||matches.length!==1||matches[0].rights?.[k]!==true);
}

export function preflight(mic,product,session) {
  const route=products().find(r=>r.mic===mic&&r.product===product);
  if (!route) throw Error('UNKNOWN_PRODUCT');
  const today=new Date().toISOString().slice(0,10);
  const missing=Object.fromEntries(Object.keys(rules).map(action=>
    [action,missingRights(route,action,session,today,ledger.grants)]));
  return {...route,session,missing,terms:ledger.reviews.find(r=>r.product===product)??null,
    existingForwardRoute:forwardArchiveEnabled(mic,session)};
}

// Return only audit metadata. Decryption is gated and cannot feed the model or the website.
export function inspectPrivateEnvelope(mic,product,session,record,catalogSha256,privateKey) {
  const check=preflight(mic,product,session);
  if (check.missing.research.length) throw Error('BUSINESS_RESEARCH_BLOCKED');
  if (!check.existingForwardRoute) throw Error('NO_FORWARD_ROUTE');
  const envelope=checkedForwardArchive(record,mic,session,catalogSha256);
  const payload=openForwardArchive(envelope,privateKey);
  if (payload.market!==mic||payload.session!==session||payload.provenance?.product!==product||
      payload.provenance?.source!==check.source||!Array.isArray(payload.rows))
    throw Error('AUTHENTICATED_PRODUCT_REQUIRED');
  return {mic,product,session,rows:payload.rows.length,payloadSha256:envelope.payloadSha256};
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [session,mic,product]=process.argv.slice(2);
  const rows=mic?[preflight(mic,product,session)]:products().map(r=>preflight(r.mic,r.product,session));
  console.log(JSON.stringify(rows,null,2));
}
