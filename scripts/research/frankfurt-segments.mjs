import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {issuer,screen} from './regional-issuers.mjs';
import {validIsin} from './nordic-main.mjs';
import {approvedCompanyUniverse} from '../history/company-register.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const targets=['FRAS','FRAB','FRAA','HANA','XHAN'];
const date='2026-12-15';
const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const url='https://www.cashmarket.deutsche-boerse.com/resource/blob/2289108/22e9c620ee0128ee6243d78bf9b7f67d/data/t7-xfra-BF-allTradableInstruments.csv';

export function parse(text,selected=targets) {
  const [venue,stamp,head,...lines]=text.trimEnd().split(/\r?\n/);
  if(venue!=='Market:;XFRA'||stamp!=='Date Last Update:;15.12.2026') throw Error('WRONG_REFERENCE');
  const fields=head.split(';');
  const positions=['MIC Code','Instrument Type','Currency','Product Status','Instrument Status',
    'DisableOnBookTrading','Primary Market MIC Code','ISIN','Mnemonic','First Trading Date',
    'Last Trading Date','Market Segment'].map(k=>fields.indexOf(k));
  if(positions.includes(-1)||new Set(positions).size!==positions.length) throw Error('HEADER');
  const rows=[],counts=new Map();
  for(const line of lines) {
    const cells=line.split(';');
    if(cells.length!==fields.length) throw Error('COLUMN_COUNT');
    const [mic,type,ccy,product,status,off,primary,isin,symbol,start,end,segment]=positions.map(i=>cells[i]);
    if(mic!=='XFRA'||type!=='CS'||ccy!=='EUR'||product!=='Active'||status!=='Active'||off!=='N') continue;
    if(!valid(start)||start>date||(end&&(!valid(end)||end<date))) continue;
    counts.set(isin,(counts.get(isin)??0)+1);
    if(selected.includes(primary)) rows.push({primary,isin,symbol,segment,start});
  }
  if(!rows.length) throw Error('NO_SHARES');
  return rows.map(r=>({...r,flags:counts.get(r.isin)!==1||!validIsin(r.isin)||!r.symbol.trim()?['IDENTITY_REVIEW']:[]}));
}

export async function build(dir) {
  const bytes=gunzipSync(await readFile(join(dir,'fra.gz')));
  const rows=parse(bytes.toString('latin1'));
  const catalog=await readFile('research/admission/frankfurt/candidate-companies.json');
  const review=Object.groupBy(JSON.parse(catalog).shares,r=>r.isin);
  const approved=new Set((await approvedCompanyUniverse()).flatMap(m=>m.shares.map(s=>s.issuerId?.replace(/^LEI:/,''))));
  const earlier=JSON.parse(await readFile('research/admission/2026-12-15/segments.json'));
  const old=new Set(earlier.worklist.flatMap(m=>[...m.review,...m.repairs].map(r=>r.isin)));
  for(const row of rows) {
    if(row.flags.length) continue;
    const file=join(dir,row.isin);
    let raw;
    try { raw=await readFile(file); }
    catch(e) {
      if(e.code!=='ENOENT') throw e;
      row.flags.push('SOURCE_MISSING');
      continue;
    }
    row.sha256=digest(raw);
    row.observedAt=(await stat(file)).mtime.toISOString();
    try { Object.assign(row,issuer(JSON.parse(raw),row.isin,row.observedAt)); }
    catch(e) { row.flags.push(e instanceof SyntaxError?'INVALID_RESPONSE':e.message); }
  }
  const byLei=Object.groupBy(rows.filter(r=>r.lei),r=>r.lei);
  const worklist=targets.map(primary=>{
    const local=rows.filter(r=>r.primary===primary);
    for(const r of local) {
      const matches=review[r.isin]??[];
      if(r.lei) r.flags.push(...screen(matches.length===1?matches[0]:null,r.lei,approved,byLei[r.lei].length>1));
    }
    return {primary,localStatus:primary.startsWith('FRA')?'PARTIAL':'BLOCKED_HANNOVER_403',
      listedInFrankfurt:local.length,leiMatches:local.filter(r=>r.lei).length,
      beyondSegmentReport:local.filter(r=>!old.has(r.isin)).length,
      activityMatches:local.filter(r=>!r.flags.length),repairs:local.filter(r=>r.flags.length)};
  });
  return {date,url,sha256:digest(bytes),catalogHash:digest(catalog),worklist,
    issuerSource:'https://api.gleif.org/api/v1/lei-records?filter%5Bisin%5D={isin}&page%5Bsize%5D=100',
    uniqueLei:Object.keys(byLei).length,admitted:0,archived:0,publication:false,
    scope:'XFRA symbols and first trading dates only. No Hannover listing inferred. LEI registration alone does not establish operations.',
    next:'Verify local primary market, operations, issuer duplicates, calendar, close, archive, commercial and transfer rights.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await build(process.argv[2])));
