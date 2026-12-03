import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAthensDay, reviewAthensDay } from './day-file.mjs';

const day = { date: '2026-12-02', mic: 'XATH' };
const header = 'SYMBOL DATE CLOSE B/S VOLUME HIGH LOW VALUE TRANS OPEN ISIN';
const a = 'GRS000000001', b = 'GRS000000002', c = 'GRS000000003';
const lines = [
  'AAA 02/12/2026 1.65 - 6 1.75 1.55 9.50 3 1.60 ' + a,
  'BBB 02/12/2026 3.40 - 0 0 0 0 0 0 ' + b,
  'CCC 02/12/2026 4.60 - 3 0 0 0 1 0 ' + c,
];
const data = (...lines) => Buffer.from([header, ...lines, ''].join('\r\n'));
const parsed = parseAthensDay(data(...lines), day);
assert.equal(parsed.byIsin.get(a).open, 1.60);
assert.equal(parsed.byIsin.get(b).open, null);
assert.equal(parsed.byIsin.get(b).close, 3.40);
assert.equal(parsed.byIsin.get(b).status, 'NO_EXECUTION_REPORTED');
assert.equal(parsed.byIsin.get(c).status, 'INCOMPLETE_OR_CONFLICT');
assert.throws(() => parseAthensDay(data(lines[0].replace('02/12', '01/12')), day), /ATHENS_FILE_DATE_MISMATCH/);
assert.throws(() => parseAthensDay(data(lines[0], lines[0]), day), /ATHENS_FILE_IDENTITY/);
assert.throws(() => parseAthensDay(Buffer.from('<html>maintenance</html>'), day), /ATHENS_FILE_HEADER/);
assert.throws(() => parseAthensDay(data(lines[0]), {...day, date:'2026-02-31'}), /ATHENS_FILE_PARAMETERS/);
assert.deepEqual(reviewAthensDay(parsed, [
  { venue: 'XATH', ticker: 'WRONG', isin: a },
  { venue: 'XATH', ticker: 'BBB', isin: b },
  { venue: 'XATH', ticker: 'CCC', isin: c },
  { venue: 'ENAX', ticker: 'BBB', isin: b }
], 'XATH'), {
  matched: 2, executions: 0, withoutExecution: 1, officialClose: 2,
  unresolved: [{ ticker:'WRONG',reason:'IDENTITY_NOT_MATCHED' },{ ticker:'CCC',reason:'INCOMPLETE_OR_CONFLICT' }]
});

const growthHeader = 'DATE ISIN SYMBOL(GR) SYMBOL(EN) PRICE VOLUME MAX MIN TRADE VALUE TRADES OPENING % CHANGE';
const fields = ['20261202',a,'TESTGR','TEST','13250','20','14400','11500','260000','4','12400','-200'];
const widths = [8,15,12,12,12,16,12,12,20,8,12,10];
const row = fields.map((x,i) => x.padEnd(widths[i])).join(' ') + ' ';
const growth = parseAthensDay(Buffer.from(growthHeader+'\r\n'+row+'\r\n'), { ...day,mic:'ENAX' });
assert.equal(growth.byIsin.get(a).open,1.24);
assert.equal(growth.byIsin.get(a).close,1.325);
assert.equal(growth.byIsin.get(a).mic,'ENAX');

const plan = JSON.parse(readFileSync(new URL('./preparation.json', import.meta.url)));
assert.equal(plan.publicationAllowed,false);
assert.equal(plan.scheduled,false);
const known = new Set(plan.candidates.map(c => c.isin));
assert.equal(known.size,plan.candidates.length);
for (const candidate of plan.candidates) assert.ok(!(candidate.ticker in plan.notAdmittedExamples));
assert.equal(plan.candidates.length,Object.values(plan.fileReviews).reduce((sum,c) => sum+c.matched,0));
console.log('ATHENS_OFFLINE_PREPARATION_TEST_PASSED');
