import assert from 'node:assert/strict';
import {timeline} from './six-segments.mjs';
const u={mic:'XSWX',isin:'CH0012221716',quoteUnit:'CHF',catalogSymbol:'ABBN',lei:'example',
  next:'CHECK_SEGMENT_AND_PRIMARY'};
const day=[u.isin,'CHF','2026-11-02','Blue Chip Shares','1222171','ABB Ltd','Registered Share'];
const later=[...day];later[2]='2026-11-03';
const [stable]=timeline([later,day],[u]);
assert.equal(stable.history[0].days,2);
assert.equal(stable.history[0].first,day[2]);
assert.equal(stable.admitted,false);
assert.equal(stable.storedPairs,0);
assert.deepEqual(stable.checks,[]);
assert.throws(()=>timeline([day],[u,u]));
const [conflict]=timeline([day,day],[u]);
assert.deepEqual(conflict.conflicts,[day[2]]);
assert.equal(conflict.history.length,0);
assert.equal(timeline([day],[{...u,quoteUnit:'USD'}]).length,2);
for(const [i,val] of [[3,'Sparks Shares'],[4,'42'],[5,'Changed'],[6,'Bearer Share']]){
  const line=[...later];line[i]=val;
  assert(timeline([day,line],[u])[0].checks.includes('REFERENCE_CHANGE'));
}
assert(timeline([day],[{...u,catalogSymbol:'456'}])[0].checks.includes('VALOR_MISMATCH'));
for(const segment of ['Separate Trading Lines','Secondary Listed & Misc. Shares','Unknown']){
  const other=[...day];other[3]=segment;
  assert(timeline([other],[u])[0].checks.includes('SECONDARY_OR_SEPARATE'));
}
assert.equal(timeline([day],[])[0].next,'REVIEW');
assert.equal(timeline([],[u])[0].next,'REVIEW');
