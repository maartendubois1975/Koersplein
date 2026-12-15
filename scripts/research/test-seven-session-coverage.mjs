import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => JSON.parse(readFileSync(path,'utf8'));
const segments = {XAMS:['XAMS'], XBRU:['XBRU','ALXB','MLXB'], XDUB:['XMSM','XACD','XESM'], XLIS:['XLIS','ENXL','ALXL'], XPAR:['ALXP','XMLI','XPAR']};
const hashes = new Set();
for (const [date,files] of [['2026-12-14',['seven-tapes']],['2026-12-15',['six-current','oslo-current']]]) {
  const pending = new Set(['XAMS','XBRU','XDUB','XLIS','XPAR','XMIL','XOSL']);
  for (const file of files) {
    const report = read('research/admission/2026-12-15/'+file+'.json');
    assert.equal(report.session,date);
    assert.equal(report.storedPairs,0);
    assert.equal(report.publicationApproved,false);
    assert.equal(report.modelInput,false);
    for (const m of report.markets) {
      assert.ok(pending.delete(m.market));
      assert.match(m.csvSha256,/^[a-f0-9]{64}$/);
      assert.ok(!hashes.has(m.csvSha256));
      hashes.add(m.csvSha256);
      assert.equal(m.listings,m.pairs+m.review+m.noEligiblePrint);
      assert.equal(m.pairs,m.agree+m.differ+m.noReference);
      if (['XMIL','XOSL'].includes(m.market)) {
        assert.equal(m.noReference,m.pairs);
        continue;
      }
      const snapshot = read('data/daily-sessions/'+m.market+'/'+date+'.json');
      assert.equal(snapshot.session,date);
      assert.equal(snapshot.market,m.market);
      const traded = snapshot.results.filter(r=>r.status==='TRADED');
      assert.equal(traded.length,snapshot.counts.TRADED);
      assert.equal(new Set(traded.map(r=>r.mic+':'+r.isin)).size,traded.length);
      for (const {mic,bar} of traded) {
        assert.ok(segments[m.market].includes(mic));
        assert.equal(bar.date,date);
        assert.ok([bar.open,bar.close].every(v=>Number.isFinite(v)&&v>0));
      }
      assert.ok(m.agree<=traded.length);
      console.log(date,m.market,traded.length,snapshot.counts.NO_TRADES??0,traded.filter(r=>!(r.bar.volume>0)).length,m.agree,m.differ);
    }
  }
  assert.equal(pending.size,0);
}
