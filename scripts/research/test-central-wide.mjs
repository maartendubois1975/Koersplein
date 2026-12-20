import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {regionalSheet} from './regional-wide.mjs';
import {wide} from './market-wide-sessions.mjs';

const now=new Date('2026-12-20T08:00Z'), date='2026-12-18';
const hash=b=>createHash('sha256').update(b).digest('hex');
const file=readFileSync('data/euronext-zurich.json');
const {shares}=JSON.parse(file);
const header='Trade Date;ISIN;Trading Currency Code;Six Product Segment Desc;Instrument Sub Type;Opening Price Chf;Daily High Price Chf;Daily Low Price Chf;Closing Price Chf;Daily Volume;Number Of Trades';
const lines=shares.map(s=>[date,s.isin,s.currency,'Blue Chip Shares','Registered Share',2,3,1,2,10,1].join(';'));
function packet(rows){
  const bytes=Buffer.from([header,...rows].join('\n'));
  return {bytes,record:{market:'XSWX',product:'XSWX:day',session:date,inventory:hash(file),sha256:hash(bytes),
    source:'https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-202612.csv'}};
}
function run(rows){
  const {bytes,record}=packet(rows);
  return regionalSheet('XSWX',date,bytes,record,now);
}
assert.throws(()=>run([lines[0]+';extra']),/CENTRAL_FILE/);
assert.throws(()=>run([lines[0].replace(date,'2026-11-30')]),/CENTRAL_DATE/);
assert.throws(()=>run([lines[0].replace(date,'2026-12-17')]),/CENTRAL_ABSENT/);
const i=shares.findIndex(s=>s.currency==='CHF');
assert.equal(run([lines[i].replace(';10;1',';0;0')]).review[i].status,'ZERO_VOLUME_REVIEW');
const duplicate=run([...lines,lines[i]]);
assert.equal(duplicate.review[i].status,'AMBIGUOUS_LINE');
assert.equal(duplicate.unbound,2);
const packets={['XSWX@'+date]:packet(lines)};
if(process.env.SYNTHETIC_GPW){
  const bytes=readFileSync(process.env.SYNTHETIC_GPW);
  packets['XWAR@'+date]={bytes,record:{market:'XWAR',product:'XWAR:day',session:date,
    inventory:hash(readFileSync('data/euronext-warsaw.json')),sha256:hash(bytes),
    source:'https://www.gpw.pl/archiwum-notowan?fetch=1&type=10&instrument=&date=18-12-2026'}};
}
const {summary}=await wide(now,{},packets);
for(const key of Object.keys(packets)){
  const market=summary.markets[key.slice(0,4)];
  const session=market.sessions.find(s=>s.date===date);
  assert.equal(session.evidence.archiveWrite,false);
  assert.equal(session.unbound,0);
  assert.equal(session.counts.LINE_PROOF_REQUIRED,key.startsWith('XWAR')?394:shares.filter(s=>s.currency==='CHF').length);
  console.log(key,session.counts,session.evidence.missingArchive);
}
