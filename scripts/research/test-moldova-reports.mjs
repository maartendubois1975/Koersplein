import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const report = JSON.parse(readFileSync('research/admission/2026-12-14/moldova.json'));
assert.equal(report.mode, 'RESEARCH_ONLY');
assert.deepEqual([report.admitted, report.archived, report.confirmedNoTrade], [0, 0, 0]);
assert.deepEqual(report.invalidISIN, {PR:['MD14ARGO1006'], MTF:[]});
assert.deepEqual(report.registerRows, {PR:13, MTF:16});
assert.equal(Object.keys(report.sources).length, 13);
const sessions = Object.values(report.sessions);
assert.equal(sessions.length, 10);
assert.equal(sessions.flatMap(s => s.matched).length, 7);
assert.equal(sessions.reduce((n, s) => n + (s.counts.outsideInteractiveShares ?? 0), 0), 52);
execFileSync('python3', ['-B', '-c', `
import runpy
from datetime import date
m = runpy.run_path('scripts/research/moldova-reports.py')
code = 'MD14BFCM1001'
assert m['valid'](code) and not m['valid']('MD14ARGO1006')
registry = {code: ('Example S.A.', 10, 1000)}
row = [code,'SA Example',20,200,9,11,10,10,1000,2,1]
for i, v, status in [(0,code,'rangeAndSharesOnly'),(1,'Other','identityReview'),
                     (2,None,'unconfirmed'),(3,500,'inconsistent'),(8,999,'identityReview'),
                     (10,0,'unconfirmed'),(6,14,'inconsistent')]:
    changed = row.copy()
    changed[i] = v
    assert m['check'](changed, registry) == status
rows = [[], ['14/12/2026 PR'], [], [], ['Market Trades'], [], [],
        ['Buy and Sell interactive'], m['HEADER'], row, [''], ['Auction'], row]
result = m['screen'](rows,'PR',date(2026,12,14),registry)
assert result['counts'] == {'ambiguous':1,'outsideInteractiveShares':1}
assert not result['matched']
try:
    m['screen'](rows,'MTF',date(2026,12,14),registry)
except ValueError:
    pass
else:
    raise AssertionError('Accepted mismatched segment')
`]);
console.log('Moldova register and transaction boundaries PASS');
