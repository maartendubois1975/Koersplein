import { createHash } from 'node:crypto';
import { validSessionDate } from '../../daily-session-view.mjs';

// Header names, not column offsets: T7 adds fields between releases.
function csv(text) {
  const rows = [], row = []; let cell = '', quoted = false;
  for (let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') { if(quoted && text[i+1]==='"'){cell+='"';i++;} else if(quoted || cell==='') quoted=!quoted; else throw Error('T7_CSV_QUOTE'); }
    else if(!quoted && (c===';' || c==='\n')) { row.push(cell.replace(/\r$/,''));cell='';if(c==='\n'){rows.push(row.splice(0));} }
    else cell+=c;
  }
  if(quoted)throw Error('T7_CSV_UNCLOSED_QUOTE');
  if(cell || row.length){row.push(cell.replace(/\r$/,''));rows.push(row);}
  return rows.filter(r=>r.some(Boolean));
}
const frankfurtIpoMics = new Set(['XETR','XETA','XETB','XFRA','FRAA','FRAB','FRAS']);
export const primaryMarketDefinitionUrl='https://www.cashmarket.deutsche-boerse.com/resource/blob/2760620/c30dc4599d3d756bbb6ed494bbe54862/data/Cash_Markets_Instrument_Reference_Data_Guide_v.1.0.pdf';
export function reviewXetraReference(raw, { observedOn, sourceUrl, approvedIsins=[] }={}) {
  if(!validSessionDate(observedOn) || !/^https:\/\/www\.cashmarket\.deutsche-boerse\.com\/resource\/blob\//.test(sourceUrl??''))throw Error('T7_REFERENCE_CONTEXT');
  const rows=csv(Buffer.isBuffer(raw)?raw.toString('utf8'):raw);
  if(rows[0]?.[0]!=='Market:' || rows[0][1]!=='XETR' || rows[1]?.[0]!=='Date Last Update:')throw Error('T7_REFERENCE_MARKET');
  const m=rows[1][1].match(/^(\d{2})\.(\d{2})\.(\d{4})$/), sourceDate=m&&`${m[3]}-${m[2]}-${m[1]}`;
  if(!validSessionDate(sourceDate))throw Error('T7_REFERENCE_DATE');
  const header=rows[2];if(new Set(header).size!==header.length)throw Error('T7_REFERENCE_DUPLICATE_HEADER');
  const required=['Product Status','Instrument Status','Instrument','ISIN','Instrument ID','Mnemonic','MIC Code','Instrument Type','Primary Market MIC Code','Currency','Market Segment'];
  if(required.some(k=>!header.includes(k)))throw Error('T7_REFERENCE_FIELDS');
  const instruments=rows.slice(3).map(row=>{if(row.length!==header.length)throw Error('T7_REFERENCE_ROW_WIDTH');return Object.fromEntries(header.map((k,i)=>[k,row[i]]));});
  const ids=new Set(), types={}, decisions={}, shares=[], admitted=new Set(approvedIsins);
  for(const r of instruments) {
    if(r['MIC Code']!=='XETR' || !r['Instrument ID'] || ids.has(r['Instrument ID']))throw Error('T7_REFERENCE_IDENTITY');
    ids.add(r['Instrument ID']);types[r['Instrument Type']]=(types[r['Instrument Type']]??0)+1;
    if(r['Instrument Type']!=='CS'){decisions.NON_SHARE=(decisions.NON_SHARE??0)+1;continue;}
    if(!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(r.ISIN)||!r.Instrument)throw Error('T7_SHARE_IDENTITY');
    let disposition;
    if(r['Product Status']!=='Active'||r['Instrument Status']!=='Active')disposition='INACTIVE';
    else if(!r.Mnemonic)throw Error('T7_ACTIVE_SHARE_SYMBOL');
    else if(admitted.has(r.ISIN))disposition='ALREADY_IN_OPERATIONAL_REGISTER';
    else if(!frankfurtIpoMics.has(r['Primary Market MIC Code']))disposition='OTHER_IPO_VENUE_REVIEW';
    else disposition='FRANKFURT_IPO_REVIEW';
    decisions[disposition]=(decisions[disposition]??0)+1;
    shares.push({isin:r.ISIN,symbol:r.Mnemonic,name:r.Instrument,tradingMic:'XETR',currency:r.Currency,
      instrumentId:r['Instrument ID'],ipoVenueMic:r['Primary Market MIC Code'],segment:r['Market Segment'],disposition,
      currentPrimaryListingVerified:false,operatingCompanyVerified:false});
  }
  const future=sourceDate>observedOn;
  return {schemaVersion:1,scope:'REFERENCE_IDENTITY_RESEARCH_ONLY',observedOn,sourceDate,
    status:future?'FUTURE_DATED_REFERENCE_ONLY':'REFERENCE_REVIEW_REQUIRED',publicationApproved:false,
    sourceUrl,sourceSha256:createHash('sha256').update(raw).digest('hex'),market:'XETR',instruments:instruments.length,
    instrumentTypes:types,decisions,primaryMarketDefinitionUrl,
    primaryMarketDefinition:'IPO home venue; does not establish the current primary listing.',
    admissionBlockers:[...(future?['FUTURE_REFERENCE_DATE']:[]),'CURRENT_PRIMARY_LISTING_UNVERIFIED','OPERATING_COMPANY_REVIEW_REQUIRED','ISSUER_DEDUPLICATION_REQUIRED','PUBLICATION_RIGHTS_UNVERIFIED'],
    shares:shares.sort((a,b)=>a.isin.localeCompare(b.isin)||a.instrumentId.localeCompare(b.instrumentId))};
}
