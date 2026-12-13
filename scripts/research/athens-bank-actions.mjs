import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validSessionDate } from '../../daily-session-view.mjs';

const notices = [
  {
    file:'june.pdf', symbol:'ALPHA', oldIsin:'GRS015003007', newIsin:'GRS830003000',
    url:'https://www.alpha.gr/-/media/AlphaGr/Files/Group/Corporate-Announcements/2025/20250627-etairiki-anakoinosi-en.pdf',
    sha256:'2d242174a392c6218d8d44741df80222a9e30a621cea028a327b99ac45cdaf9c',
    action:'REVERSE_MERGER', noticeDate:'2025-06-27', effectiveDate:'2025-06-27',
    lastTradingDate:'2025-06-24', start:'2025-06-30', oldShares:1, newShares:1, issued:2315124036,
    evidence:['Completion of the merger between Alpha Services and Holdings S.A. and Alpha Bank S.A.',
      'for any one (1) existing common','receives one (1) new common','2.315.124.036 new',
      'Monday, 30.6.2025','the Merger (24.6.2025)','[27.6.2025]']
  },
  {
    file:'mar.pdf', symbol:'CREDIA', oldIsin:'GRS001003037', newIsin:'GRS001003045',
    url:'https://www.crediabank.com/media/ilidaxah/03032023_announcement_listing_of_shares-reverse_split_en.pdf',
    sha256:'9b9161af221b0e16d3f0239e33a5d755fd46fe647bd14b1aa25ea20147eeab93',
    action:'REVERSE_SPLIT', noticeDate:'2023-03-03', recordDate:'2023-03-09',
    lastTradingDate:'2023-03-07', start:'2023-03-13', oldShares:150, newShares:1, issued:9971190,
    evidence:['ATTICA BANK','Athens, 03.03.2023','one hundred fifty (150) existing shares to one (1) new share',
      '07.03.2023 is set as the last day','09.03.2023 (Record Date)','9,971,190 new','shall start on 13.03.2023']
  },
  {
    file:'credia.pdf', symbol:'CREDIA', oldIsin:'GRS001003045', newIsin:'GRS001003052',
    url:'https://www.crediabank.com/media/qkufeacx/20241014_eng_announcement-reverse-split_f.pdf',
    sha256:'9d12c5e3c8bce96f369fd6541115e2988e5b74a7a418e6f4e77a2150997a8d66',
    action:'REVERSE_SPLIT', noticeDate:'2024-10-14', recordDate:'2024-10-17',
    lastTradingDate:'2024-10-15', start:'2024-10-21', oldShares:100, newShares:1, issued:530644,
    evidence:['ATTICA BANK','Athens, 14 October 2024','one hundred (100) existing shares to one (1) new share',
      '15.10.2024 is set as the last day','17.10.2024 (Record Date)','530,644 new','shall start on 21.10.2024']
  }
];

export function timeline(target, actions) {
  const lines = [...target.previous].reverse().concat(target);
  if (new Set(lines.map(l=>l.isin)).size !== lines.length) throw Error('DUPLICATE_LINE');
  return lines.slice(1).map((next,i) => {
    const old = lines[i];
    if (old.neverPublished || ![old.start,old.end,next.start].every(validSessionDate) ||
        old.start > old.end || old.end >= next.start) throw Error('INVALID_LINE_BOUNDARY');
    const matches = actions.filter(a=>a.oldIsin === old.isin && a.newIsin === next.isin);
    const a = matches[0];
    if (matches.length > 1 || (a && (a.symbol !== target.symbol || a.start !== next.start ||
        a.lastTradingDate < old.start || a.lastTradingDate > old.end || a.noticeDate >= next.start ||
        (a.recordDate && !(a.lastTradingDate < a.recordDate && a.recordDate < next.start)) ||
        (a.action === 'REVERSE_SPLIT' && old.lei !== next.lei) ||
        (a.action === 'REVERSE_MERGER' && a.effectiveDate !== old.end)))) throw Error('NOTICE_CONFLICT');
    return { symbol:target.symbol, mic:'XATH', oldIsin:old.isin, newIsin:next.isin,
      registrationEnd:old.end, start:next.start, status:a ? 'ISSUER_TERMS' : 'NOTICE_REQUIRED',
      notice:a ?? null, availableAt:null, spliceAllowed:false, firstExecutionVerified:false, ipoEligible:false };
  });
}

export async function build(dir) {
  const {results} = JSON.parse(await readFile('research/admission/2026-12-12/athens-predecessors.json'));
  const actions = [];
  for (const {file,evidence,...a} of notices) {
    const path = join(dir,file);
    const pdf = await readFile(path);
    if (createHash('sha256').update(pdf).digest('hex') !== a.sha256) throw Error('NOTICE_CHANGED');
    const body = execFileSync('pdftotext',['-','-'],{input:pdf,encoding:'utf8'}).replace(/\s+/g,' ');
    if (!evidence.every(text=>body.includes(text))) throw Error('NOTICE_TEXT '+file);
    actions.push({...a, observedAt:(await stat(path)).mtime.toISOString()});
  }
  const rows = results.filter(r=>['ALPHA','CREDIA'].includes(r.symbol)).flatMap(r=>timeline(r,actions));
  if (rows.filter(r=>r.notice).length !== actions.length) throw Error('UNBOUND_NOTICE');
  return { retrospectiveOnly:true, publicationApproved:false, modelInput:false, rows };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await build(process.argv[2]),null,2));
}
