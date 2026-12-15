import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {parse} from './frankfurt-segments.mjs';
import {issuer,screen} from './regional-issuers.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const targets=['XFRA','AIMX','ALXB','ALXP','ENXL'];
const json=async path=>JSON.parse(await readFile(path));
const hash=raw=>createHash('sha256').update(raw).digest('hex');

export async function build(dir){
  const prior=await json('research/admission/2026-12-15/frankfurt-segments.json');
  const bytes=gunzipSync(await readFile(join(dir,'fra.gz')));
  if(hash(bytes)!==prior.sha256) throw Error('REFERENCE_MISMATCH');
  const rows=parse(bytes.toString('latin1'),targets);
  const local=new Map(),approved=new Set();
  for(const market of await approvedCompanyUniverse()) for(const s of market.shares){
    if(s.issuerId) approved.add(s.issuerId.replace(/^LEI:/,''));
    local.set(s.isin,s.primaryMic??s.mic??market.mic);
  }
  const frankfurt=Object.groupBy((await json('research/admission/frankfurt/candidate-companies.json')).shares,s=>s.isin);
  const london=Object.groupBy((await json('data/euronext-london.json')).shares,s=>s.isin);
  const previous=new Set(prior.worklist.flatMap(m=>[...m.repairs,...m.activityMatches].map(r=>r.lei).filter(Boolean)));
  for(const r of rows){
    r.approvedMic=local.get(r.isin)??null;
    if(r.primary==='AIMX') r.londonInventoryMatches=london[r.isin]?.length??0;
    if(r.flags.length) continue;
    const file=join(dir,r.isin);
    let raw;
    try{raw=await readFile(file);}
    catch(e){if(e.code!=='ENOENT') throw e; r.flags.push('SOURCE_MISSING'); continue;}
    r.sha256=hash(raw);
    r.observedAt=(await stat(file)).mtime.toISOString();
    try{Object.assign(r,issuer(JSON.parse(raw),r.isin,r.observedAt));}
    catch(e){r.flags.push(e instanceof SyntaxError?'INVALID_RESPONSE':e.message);}
  }
  const grouped=Object.groupBy(rows.filter(r=>r.lei),r=>r.lei);
  for(const r of rows){
    if(r.approvedMic) r.flags.push(r.approvedMic===r.primary?'ALREADY_APPROVED':'OTHER_APPROVED_MIC');
    if(r.lei){
      const matches=frankfurt[r.isin]??[];
      r.flags.push(...screen(matches.length===1?matches[0]:null,r.lei,approved,
        grouped[r.lei].length>1||previous.has(r.lei)));
    }
    if(r.primary!=='XFRA') r.flags.push('LOCAL_LISTING_CHECK');
  }
  const worklist=targets.map(primary=>{
    const local=rows.filter(r=>r.primary===primary);
    return {primary,listed:local.length,matched:local.filter(r=>r.lei).length,
      alreadyApproved:local.filter(r=>r.approvedMic===primary).length,
      review:local.filter(r=>!r.flags.length),repairs:local.filter(r=>r.flags.length)};
  });
  return {url:prior.url,date:prior.date,sha256:prior.sha256,issuerSource:prior.issuerSource,
    worklist,uniqueLei:Object.keys(grouped).length,admitted:0,archived:0,publication:false,
    scope:'Frankfurt instruments only. Primary MIC indications do not establish local history or operating status.',
    next:'Verify local listings, activity, dates and rights for storage, commercial use and transfer before admission.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
