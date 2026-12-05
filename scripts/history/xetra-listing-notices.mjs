import {createHash} from 'node:crypto';
import {cleanProfile} from './company-profile-review.mjs';
import {validSessionDate} from '../../daily-session-view.mjs';
const hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const iso=s=>{const m=s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);return m?`${m[3]}-${m[2]}-${m[1]}`:null;};
export function projectXetraDeletionNotice(source){
 const url=new URL(source.url),route=url.pathname.match(/\/Xetra-Frankfurt-Newsboard\/XETR-Deletion-of-Instruments-from-XETRA-(\d{2}\.\d{2}\.\d{4})-\d+$/);
 if(url.origin!=='https://www.cashmarket.deutsche-boerse.com'||!route||hash(source.raw)!==source.sha256||!Number.isFinite(Date.parse(source.retrievedAt)))throw Error('XETRA_NOTICE_SOURCE');
 const headers=[...source.raw.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(m=>cleanProfile(m[1]));
 const title='XETR: Deletion of Instruments from XETRA - '+route[1];if(headers.filter(h=>h===title).length!==1)throw Error('XETRA_NOTICE_TITLE');
 const paragraphs=[...source.raw.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m=>m[1]).filter(p=>cleanProfile(p).startsWith('The following instruments on XETRA do have their last trading day on '));if(paragraphs.length!==1)throw Error('XETRA_NOTICE_BODY');
 const lines=paragraphs[0].split(/<br\s*\/?>/gi).map(cleanProfile).filter(Boolean),lastTradingDate=iso(route[1]);
 if(!validSessionDate(lastTradingDate)||lines[0]!==`The following instruments on XETRA do have their last trading day on ${route[1]}.`||!lines.some(l=>l==='ISIN Name'))throw Error('XETRA_NOTICE_DATE');
 const records=lines.slice(lines.indexOf('ISIN Name')+1).map(l=>{const m=l.match(/^([A-Z]{2}[A-Z0-9]{9}\d)\s+(.+)$/);if(!m)throw Error('XETRA_NOTICE_RECORD');return {isin:m[1],name:m[2]};});if(!records.length||new Set(records.map(r=>r.isin)).size!==records.length)throw Error('XETRA_NOTICE_RECORDS');
 const proof={schemaVersion:1,scope:'OFFICIAL_XETRA_LAST_TRADING_DAY_NOTICE',mic:'XETR',lastTradingDate,records,excerpt:lines[0],sourceUrl:url.href,sourceSha256:source.sha256,retrievedAt:source.retrievedAt};return {...proof,metadataSha256:hash(proof)};
}
export function applyXetraListingNotices(built,report){
 if(built.catalog.mic!=='XETR'||report?.scope!=='REVIEWED_XETRA_DELETION_DECISIONS'||report.publicationApproved!==false||!Number.isFinite(Date.parse(report.reviewedAt))||!Array.isArray(report.decisions)||new Set(report.decisions.map(d=>d.isin)).size!==report.decisions.length)throw Error('XETRA_NOTICE_REVIEW_SCOPE');
 const asOf=report.reviewedAt.slice(0,10),shares=built.catalog.shares.map(s=>({...s})),excluded=built.excluded.map(s=>({...s}));
 for(const d of report.decisions){const p=d.notice,{metadataSha256,...fields}=p;const u=new URL(p.sourceUrl);if(d.decision!=='QUARANTINE_AFTER_LAST_TRADING_DAY'||!d.rationale||p.scope!=='OFFICIAL_XETRA_LAST_TRADING_DAY_NOTICE'||p.mic!=='XETR'||u.origin!=='https://www.cashmarket.deutsche-boerse.com'||!u.pathname.includes('/XETR-Deletion-of-Instruments-from-XETRA-')||metadataSha256!==hash(fields)||!/^[a-f0-9]{64}$/.test(p.sourceSha256??'')||!validSessionDate(p.lastTradingDate)||!p.records.some(r=>r.isin===d.isin)||!Number.isFinite(Date.parse(p.retrievedAt))||Date.parse(p.retrievedAt)>Date.parse(report.reviewedAt)||p.excerpt.split(/\s+/).length>25)throw Error('XETRA_NOTICE_REVIEW_PROOF');
  if(p.lastTradingDate>=asOf)continue;
  const index=shares.findIndex(s=>s.isin===d.isin),old=index<0?excluded.find(s=>s.isin===d.isin):shares.splice(index,1)[0];if(!old)throw Error('XETRA_NOTICE_UNMATCHED_IDENTITY');
  const next={...old,reason:'OFFICIAL_XETRA_LAST_TRADING_DAY_PASSED',previousSelectionReason:Object.hasOwn(old,'previousSelectionReason')?old.previousSelectionReason:old.reason??null,currentListingStatus:'DELETED_FROM_XETRA',lastTradingDate:p.lastTradingDate,listingDeletionEvidence:p.sourceUrl,listingDeletionReferenceSha256:p.metadataSha256,reviewedAt:report.reviewedAt};
  const prior=excluded.findIndex(s=>s.isin===d.isin);if(prior<0)excluded.push(next);else excluded[prior]=next;
 }
 return {catalog:{...built.catalog,shares},excluded:excluded.sort((a,b)=>a.isin.localeCompare(b.isin))};
}
