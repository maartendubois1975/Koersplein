import {checkedIssuerPdf} from './issuer-pdf-source.mjs';
import {createHash} from 'node:crypto';import {cleanProfile} from './company-profile-review.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const specs={
 DE000A2DA588:{"url":"https://www.cashmarket.deutsche-boerse.com/resource/blob/5019558/e83c9cd9781c758dfc0d455cd144dcc7/data/Modification_RM.pdf","announcedOn":"2026-03-18","effectiveDate":"2026-03-19","lastOldSegmentDay":"2026-03-18","previousSegment":"Prime Standard","segment":"General Standard","excerpts":["Änderung ab 19. März 2026","Namens-Stammaktien"],"format":"PDF_TEXT","documentSha256":"c0981aa91aad0b1d63d230ae1133c6f26712ac6335ffefbf864f0d02b5b0765b","documentTextSha256":"5d69e49cd6961c4a5583edb14996f649564342025d0f8dd0409f272a81f16524"},
 DE0005167902:{url:'https://www.3u.net/en/newsroom/latest-news/corporate-news/move-to-the-scale-segment-takes-effect-on-2-december-2026/',announcedOn:'2026-11-26',effectiveDate:'2026-12-02',lastOldSegmentDay:'2026-12-01',previousSegment:'Prime Standard',segment:'Scale',excerpts:['from 2 December 2026','Scale segment','Trading via Xetra and on the Frankfurt Stock Exchange will continue without interruption.']},
 DE0005156236:{url:'https://schweizer.ag/unternehmen/news-veranstaltungen/detail/schweizer-electronic-ag-wechselt-in-das-boersensegment-scale-der-frankfurter-wertpapierboerse/',announcedOn:'2026-09-29',effectiveDate:'2026-09-30',lastOldSegmentDay:'2026-09-29',previousSegment:'General Standard',segment:'Scale',excerpts:['ab dem 30. September 2026','Segment Scale','Die Handelbarkeit der SCHWEIZER-Aktie bleibt durch den Segmentwechsel durchgehend gewährleistet.']},
};
export function projectIssuerSegmentTransfer(source,share){
 const spec=specs[share.isin],pdf=spec?.format==='PDF_TEXT';let text;try{text=pdf?checkedIssuerPdf(source,{url:spec.url,sha256:spec.documentSha256,textSha256:spec.documentTextSha256}):cleanProfile(source.raw);}catch{throw Error('SEGMENT_TRANSFER_SOURCE');}
 if(!spec||source.url!==spec.url||(!pdf&&hash(source.raw)!==source.sha256)||!text.includes(share.isin)||!text.includes(spec.previousSegment)||spec.excerpts.some(e=>!text.includes(e))||!Number.isFinite(Date.parse(source.retrievedAt))||source.retrievedAt.slice(0,10)<spec.effectiveDate)throw Error('SEGMENT_TRANSFER_SOURCE');
 const p={scope:'DATED_ISSUER_SEGMENT_TRANSFER_ONLY',mic:'XETR',isin:share.isin,issuerId:share.issuerId,symbol:share.symbol,sourceUrl:source.url,sourceSha256:source.sha256,retrievedAt:source.retrievedAt,...Object.fromEntries(Object.entries(spec).filter(([k])=>k!=='url')),currentTradingVerified:false,primaryListingVerified:false,inactiveDecision:false};return {...p,metadataSha256:hash(p)};
}
export function applyIssuerSegmentTransfers(catalog,report){
 if(catalog.mic!=='XETR'||report.scope!=='REVIEWED_ISSUER_SEGMENT_TRANSFERS'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.results)||new Set(report.results.map(p=>p.isin)).size!==report.results.length)throw Error('SEGMENT_TRANSFER_REPORT');
 const shares=catalog.shares.map(s=>({...s}));
 for(const p of report.results){const spec=specs[p.isin],share=shares.find(s=>s.isin===p.isin),{metadataSha256,...fields}=p;
  if(!spec||!share||p.scope!=='DATED_ISSUER_SEGMENT_TRANSFER_ONLY'||p.mic!==catalog.mic||p.issuerId!==share.issuerId||p.symbol!==share.symbol||p.sourceUrl!==spec.url||Object.entries(spec).filter(([k])=>k!=='url').some(([k,v])=>JSON.stringify(p[k])!==JSON.stringify(v))||(spec.format==='PDF_TEXT'&&p.sourceSha256!==spec.documentSha256)||metadataSha256!==hash(fields)||!/^[a-f0-9]{64}$/.test(p.sourceSha256??'')||!Number.isFinite(Date.parse(p.retrievedAt))||Date.parse(p.retrievedAt)>Date.parse(report.reviewedAt)||p.retrievedAt.slice(0,10)<p.effectiveDate||p.excerpts.join(' ').split(/\s+/).length>25||p.currentTradingVerified!==false||p.primaryListingVerified!==false||p.inactiveDecision!==false||![p.previousSegment,p.segment].includes(share.segment))throw Error('SEGMENT_TRANSFER_REVIEW_CHANGED');
  share.segment=p.segment;share.segmentBeforeTransfer=p.previousSegment;share.segmentEffectiveDate=p.effectiveDate;share.segmentLastPreviousDay=p.lastOldSegmentDay;share.segmentEvidence=p.sourceUrl;share.segmentDocumentSha256=p.metadataSha256;
 }
 return {...catalog,shares};
}
