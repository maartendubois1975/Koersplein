import {validSessionDate} from '../../daily-session-view.mjs';
import {inflateRawSync} from 'node:zlib';import {createHash} from 'node:crypto';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
export const frankfurtCompaniesUrl='https://www.cashmarket.deutsche-boerse.com/resource/blob/67858/c0cedb209ed3143463ce6675b641225b/data/Listed-companies.xlsx';
const decode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x([a-f0-9]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&amp;/g,'&');
function crc32(bytes){let crc=0xffffffff;for(const value of bytes){crc^=value;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
// This deliberately small XLSX reader supports only stored/deflated ordinary ZIP
// entries and cell values. No formula execution, links, macros or dependencies.
export function readReferenceWorkbookZip(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<22||bytes.length>20_000_000)throw Error('WORKBOOK_ZIP_SIZE');
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(bytes.readUInt32LE(p)===0x06054b50&&p+22+bytes.readUInt16LE(p+20)===bytes.length){end=p;break;}
 if(end<0||bytes.readUInt16LE(end+4)||bytes.readUInt16LE(end+6))throw Error('WORKBOOK_ZIP_DIRECTORY');
 const count=bytes.readUInt16LE(end+10),directorySize=bytes.readUInt32LE(end+12),start=bytes.readUInt32LE(end+16);if(!count||count>128||start+directorySize!==end)throw Error('WORKBOOK_ZIP_DIRECTORY');
 const files=new Map();let offset=start,total=0;
 for(let i=0;i<count;i++){
  if(offset+46>end||bytes.readUInt32LE(offset)!==0x02014b50)throw Error('WORKBOOK_ZIP_ENTRY');
  const flags=bytes.readUInt16LE(offset+8),method=bytes.readUInt16LE(offset+10),crc=bytes.readUInt32LE(offset+16),compressed=bytes.readUInt32LE(offset+20),size=bytes.readUInt32LE(offset+24),nameLength=bytes.readUInt16LE(offset+28),extra=bytes.readUInt16LE(offset+30),comment=bytes.readUInt16LE(offset+32),local=bytes.readUInt32LE(offset+42);
  if(flags&1||![0,8].includes(method)||size>10_000_000||offset+46+nameLength+extra+comment>end||local+30>start||bytes.readUInt32LE(local)!==0x04034b50)throw Error('WORKBOOK_ZIP_UNSUPPORTED');
  const name=bytes.subarray(offset+46,offset+46+nameLength).toString('utf8');if(!name||name.includes('..')||name.startsWith('/')||name.includes('\\')||files.has(name))throw Error('WORKBOOK_ZIP_NAME');
  const body=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28);if(body+compressed>start)throw Error('WORKBOOK_ZIP_BOUNDS');
  const raw=bytes.subarray(body,body+compressed),value=method===8?inflateRawSync(raw,{maxOutputLength:10_000_000}):raw;
  total+=value.length;if(value.length!==size||crc32(value)!==crc||total>30_000_000)throw Error('WORKBOOK_ZIP_INTEGRITY');files.set(name,value.toString('utf8'));offset+=46+nameLength+extra+comment;
 }
 if(offset!==end)throw Error('WORKBOOK_ZIP_DIRECTORY');return files;
}
function xmlText(xml){return decode([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>m[1]).join(''));}
export function reviewFrankfurtCompanies(bytes,{asOf,sourceUrl=frankfurtCompaniesUrl,approvedIsins=[]}={}){
 if(!validSessionDate(asOf)||sourceUrl!==frankfurtCompaniesUrl)throw Error('FRANKFURT_REVIEW_CONTEXT');
 const files=readReferenceWorkbookZip(bytes),shared=files.get('xl/sharedStrings.xml');if(!shared)throw Error('WORKBOOK_SHARED_STRINGS');
 const strings=[...shared.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(m=>xmlText(m[1]));
 const sheets=[['Prime Standard',2],['General Standard',3],['Scale',4],['Basic Board',5]],rows=[],summary=[];let sourceDate;
 for(const [segment,index] of sheets){const xml=files.get('xl/worksheets/sheet'+index+'.xml');if(!xml)throw Error('FRANKFURT_SHEET_MISSING');const values=[];
  for(const match of xml.matchAll(/<row\b(?![^>]*\/>)[^>]*>([\s\S]*?)<\/row>/g)){const row={};for(const cell of match[1].matchAll(/<c\b(?![^>]*\/>)([^>]*)>([\s\S]*?)<\/c>/g)){const ref=cell[1].match(/\br="([A-Z]+)\d+"/)?.[1],type=cell[1].match(/\bt="([^"]+)"/)?.[1],v=cell[2].match(/<v>([\s\S]*?)<\/v>/)?.[1];if(!ref)throw Error('WORKBOOK_CELL_REFERENCE');let value=type==='s'?strings[Number(v)]:type==='inlineStr'?xmlText(cell[2]):decode(v??'');if(value===undefined)throw Error('WORKBOOK_STRING_REFERENCE');row[ref]=value.trim();}values.push(row);}
  if(values[0]?.A!=='Companies in '+segment)throw Error('FRANKFURT_SHEET_SCOPE');
  const dateRow=values.find(r=>/^\d{5}$/.test(r.A??''));const serial=Number(dateRow?.A);if(!Number.isInteger(serial)||serial<40000||serial>60000)throw Error('FRANKFURT_DATE');
  const date=new Date(Date.UTC(1899,11,30)+serial*86400000).toISOString().slice(0,10);if(date>asOf||sourceDate&&date!==sourceDate)throw Error('FRANKFURT_FUTURE_OR_MIXED_DATE');sourceDate=date;
  const header=values.find(r=>r.A==='ISIN');if(!header||header.B!=='Trading Symbol'||header.C!=='Company'||header.F!=='Country'||header.G!=='Instrument Exchange')throw Error('FRANKFURT_HEADERS');
  const items=values.filter(r=>/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(r.A??'')).map(r=>({isin:r.A,symbol:r.B,name:r.C,sector:r.D,subsector:r.E,country:r.F,instrumentExchange:r.G,segment}));
  const expected=Number(values.find(r=>r.A==='Number of instruments:')?.B);if(!items.length||items.length!==expected||items.some(r=>!r.symbol||!r.name))throw Error('FRANKFURT_ROW_COUNT_OR_IDENTITY');
  rows.push(...items);summary.push({segment,instruments:items.length,reportedCompanies:Number(values.find(r=>r.A==='Number of companies:')?.B)});
 }
 const duplicateIsins=[...new Set(rows.filter((r,i)=>rows.findIndex(s=>s.isin===r.isin)!==i).map(r=>r.isin))];
 const admitted=new Set(approvedIsins),candidates=[],excluded=[];
 for(const row of rows){let reason;
  if(duplicateIsins.includes(row.isin))reason='MULTIPLE_SOURCE_SEGMENTS_REVIEW_SEPARATE';
  else if(admitted.has(row.isin))reason='ALREADY_APPROVED_OTHER_MARKET';
  else if(!row.instrumentExchange.includes('XETRA'))reason='FRANKFURT_FLOOR_ONLY_REVIEW_SEPARATE';
  else if(row.country!=='Germany'||!row.isin.startsWith('DE'))reason='FOREIGN_ISSUER_PRIMARY_REVIEW_SEPARATE';
  else if(/\bVZO?\b|\bVZNA\b|PREF|VORZ/i.test(row.name))reason='PREFERRED_LINE_REVIEW_SEPARATE';
  if(reason)excluded.push({...row,reason});else candidates.push(row);
 }
 return {schemaVersion:1,scope:'DATED_FRANKFURT_LISTED_COMPANY_REFERENCE_ONLY',market:'XETR',sourceDate,observedOn:asOf,sourceUrl,sourceSha256:sha(bytes),publicationApproved:false,
  instruments:rows.length,duplicateReferenceIsins:duplicateIsins,segments:summary,candidates:candidates.sort((a,b)=>a.isin.localeCompare(b.isin)),excluded};
}

export function buildFrankfurtCandidates(reference,issuerDecisions){
 if(reference.scope!=='DATED_FRANKFURT_LISTED_COMPANY_REFERENCE_ONLY'||reference.publicationApproved!==false||reference.sourceDate>reference.observedOn||!Array.isArray(issuerDecisions)||issuerDecisions.length!==reference.candidates.length||new Set(issuerDecisions.map(r=>r.isin)).size!==issuerDecisions.length)throw Error('FRANKFURT_ISSUER_REVIEW_SCOPE');
 const counts=new Map();for(const decision of issuerDecisions)if(decision.status==='VERIFIED_ISSUER_IDENTITY')counts.set(decision.issuerId,(counts.get(decision.issuerId)??0)+1);
 const shares=[],excluded=[];
 for(const row of reference.candidates){const issuer=issuerDecisions.find(d=>d.isin===row.isin);if(!issuer)throw Error('FRANKFURT_ISSUER_MISSING');
  if(issuer.status!=='VERIFIED_ISSUER_IDENTITY'){excluded.push({...row,reason:'ISSUER_IDENTITY_UNRESOLVED',identityStatus:issuer.status});continue;}
  if(counts.get(issuer.issuerId)>1){excluded.push({...row,issuerId:issuer.issuerId,reason:'MULTIPLE_SHARE_CLASSES_REVIEW_REQUIRED'});continue;}
  shares.push({name:row.name,company:row.name,isin:row.isin,symbol:row.symbol,ticker:row.symbol,mic:'XETR',primaryMic:'XETR',currency:'EUR',
   currencyStatus:'MARKET_DEFAULT_UNVERIFIED',currentListingStatus:'REVIEW_PENDING',referenceDate:reference.sourceDate,segment:row.segment,
   issuerId:issuer.issuerId,issuerLegalName:issuer.legalName,issuerEvidence:issuer.sourceUrl,issuerIdentityMethod:issuer.mappingMethod,
   listingSourceUrl:reference.sourceUrl,listingSourceSha256:reference.sourceSha256,sourceCountry:row.country,sourceTradingVenue:row.instrumentExchange,
   sector:row.sector,subsector:row.subsector,primaryListingStatus:'RESEARCH_CANDIDATE',operatingCompanyStatus:'REVIEW_PENDING'});
 }
 const ambiguousSymbols=new Set(shares.filter((s,i)=>shares.findIndex(r=>r.symbol===s.symbol)!==i).map(s=>s.symbol));
 for(const row of shares.filter(s=>ambiguousSymbols.has(s.symbol)))excluded.push({...row,reason:'CONFLICTING_SOURCE_SYMBOL_REVIEW_REQUIRED'});
 const unique=shares.filter(s=>!ambiguousSymbols.has(s.symbol));
 return {catalog:{mic:'XETR',exchange:'Frankfurt / Xetra',currency:'EUR',referenceDate:reference.sourceDate,reviewedOn:reference.observedOn,publicationApproved:false,
  scope:'DATED_COMPANY_CANDIDATES_CURRENT_LISTING_UNVERIFIED',shares:unique.sort((a,b)=>a.isin.localeCompare(b.isin))},excluded};
}
