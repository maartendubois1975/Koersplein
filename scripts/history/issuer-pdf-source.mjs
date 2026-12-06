import {createHash} from 'node:crypto';
const hash=value=>createHash('sha256').update(value).digest('hex');
// PDF extraction is plain text. Applying an HTML tag stripper can silently
// delete whole pages between literal '<' and '>' characters in a report.
export const normalizeIssuerPdfText=text=>String(text).replace(/\s+/g,' ').trim();
// Reviewed document bytes and independently pinned extracted text are both
// required. An arbitrary text transcript cannot impersonate an issuer PDF.
export function checkedIssuerPdf(source,pin){
 if(!pin||source?.format!=='PDF_TEXT'||source.url!==pin.url||!Buffer.isBuffer(source.bytes)||source.bytes.subarray(0,5).toString()!=='%PDF-'||hash(source.bytes)!==pin.sha256||source.sha256!==pin.sha256||typeof source.text!=='string'||hash(source.text)!==pin.textSha256||!Number.isFinite(Date.parse(source.retrievedAt)))throw Error('ISSUER_PDF_SOURCE');
 return normalizeIssuerPdfText(source.text);
}
