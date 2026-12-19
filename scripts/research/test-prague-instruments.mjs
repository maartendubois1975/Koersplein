import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {bindInstruments} from './prague-instruments.mjs';

const load=name=>JSON.parse(readFileSync('research/admission/2026-12-19/prague-'+name+'.json'));
const batch=load('instruments'),window=load('window');
const {rows,summary}=bindInstruments(batch,window);
assert.deepEqual(summary,load('bindings'));
assert.equal(summary.differentLabels,8);
assert.equal(rows.filter(x=>x.admitted||x.storedPairs).length,0);
assert.deepEqual(bindInstruments({...batch,records:batch.records.toReversed()},window).rows,rows);
for(const patch of [{currency:'EUR'},{segment:'Other'},{security:'Fund'},{sha256:'x'},
  {xetra:batch.records[1].xetra},{isin:batch.records[1].isin},{source:'https://example.org'}]){
  const copy=structuredClone(batch);
  Object.assign(copy.records[0],patch);
  assert.throws(()=>bindInstruments(copy,window),/XPRA_BINDING/);
}
execFileSync('python3',['-B','-c',`
from prague_instruments import extract
share=dict(isin="CZ0000000000",currency="CZK",segment="Prime Market")
html='<div class="js-detail-isin">CZ0000000000</div>'
for key,value in [('Market Segment','Prime Market'),('Trading Currency','CZK'),
                  ('Ticker Xetra®','ABC'),('Type Of Security','Shares')]:
    html+=f"<tr><td>{key}</td><td>{value}</td></tr>"
assert extract(html.encode(),share)['xetra']=='ABC'
for invalid in (html+html,html.replace('CZK','EUR'),html.replace('ABC',''),html.replace('0000','9999')):
    try:
        extract(invalid.encode(),share)
    except ValueError:
        continue
    raise AssertionError('Invalid metadata')
`],{cwd:'scripts/research'});
