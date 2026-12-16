import assert from 'node:assert/strict';
import {select,summarize} from './firds-selection.mjs';
import {execFileSync} from 'node:child_process';
const isin='DE0005190003',lei='YEH5ZCD6E441RHVHD759';
const stock=['MUNA',isin,lei,'BMW','EUR','2008-02-25',true];
const target={isin,lei,market:'XMUN',mic:'XMUN',selection:'PRIMARY_REVIEW'};
const run=(records,t=target)=>select(records,[],[t])[0];
assert.equal(run([stock]).isin,isin);
assert.equal(run([stock,stock]).state,'AMBIGUOUS');
assert.equal(run([stock,['MUNC',...stock.slice(1)]]).state,'SEGMENT_REVIEW');
assert.equal(run([stock],{...target,lei:'wrong'}).state,'UNMATCHED');
assert.equal(run([stock],{...target,currency:'USD'}).state,'CHECK_NOTIONAL_CURRENCY');
for(const [i,value] of [[0,'XFRA'],[1,'DE0005190004'],[2,'YEH5ZCD6E441RHVHD758'],
  [3,'BMW BTA'],[5,'2026-12-13'],[6,false]]) assert.equal(run([stock.with(i,value)]).state,'UNMATCHED');
const name={market:'XSAT',selection:'ISIN_REQUIRED',name:'Example AB'};
const record=stock.with(0,'XSAT').with(3,'EXAMPLE AB');
assert.equal(run([record],name).isin,isin);
assert.equal(run([record.with(3,'Example AB B')],name).state,'UNMATCHED');
assert.equal(select([record],[],[name,name])[0].state,'UNMATCHED');
assert.equal(summarize([run([stock])]).admitted,0);
execFileSync('python3',['-B','-c',`
import io,runpy
read=runpy.run_path('scripts/research/firds-equities.py')['records']
x=b'<BizData><RefData><FinInstrmGnlAttrbts><ClssfctnTp>ESVUFR</ClssfctnTp></FinInstrmGnlAttrbts><TradgVnRltdAttrbts><FrstTradDt>2026-11-01</FrstTradDt></TradgVnRltdAttrbts><TechAttrbts><PblctnPrd><FrDt>2026-12-01</FrDt></PblctnPrd></TechAttrbts></RefData></BizData>'
assert len(list(read(io.BytesIO(x))))==1
for y in [x.replace(b'ESVUFR',b'CEVUFR'),x.replace(b'2026-11-01',b'2027-01-01'),x.replace(b'</FrstTradDt>',b'</FrstTradDt><TermntnDt>2026-12-11</TermntnDt>')]:
    assert not list(read(io.BytesIO(y)))
try: list(read(io.BytesIO(x[:-10])))
except ValueError: pass
else: raise AssertionError()
`]);
