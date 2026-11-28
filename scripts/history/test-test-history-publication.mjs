import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { publishTestHistory } from './publish-test-history.mjs';
import { loadCompanyCatalog } from './company-register.mjs';

const root=await fs.mkdtemp(path.join(os.tmpdir(),'test-history-publication-'));
try {
  const catalog=await loadCompanyCatalog('XDUB');
  const share=catalog.shares.find(item=>item.symbol==='SENUS');
  const document=JSON.parse(await fs.readFile('data/history/XACD:'+share.isin+'.json','utf8'));
  const local=path.join(root,'history');
  await fs.mkdir(local);
  const file=path.join(local,'XACD:'+share.isin+'.json');
  await fs.writeFile(file,JSON.stringify(document));
  const markets=[{...catalog,shares:[share]}];
  const fetchImpl=async()=>({ok:true,json:async()=>({instruments:{},generatedAt:'2026-11-20'})});
  const options={markets,historyDir:local,outputDir:path.join(root,'published'),fetchImpl,now:new Date('2026-11-20T12:00:00Z')};
  assert.deepEqual(await publishTestHistory(options),{XDUB:1});
  const published=JSON.parse(await fs.readFile(path.join(options.outputDir,path.basename(file)),'utf8'));
  assert.deepEqual(published.bars,document.bars);
  const wrong={...document,instrument:{...document.instrument,mic:'XMSM'}};
  await fs.writeFile(file,JSON.stringify(wrong));
  await assert.rejects(()=>publishTestHistory(options),/identiteit/);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(options.outputDir,path.basename(file)),'utf8')).bars,document.bars);
  console.log('Canonical history publication without legacy manifest and atomic rejection of wrong MIC PASS');
} finally {await fs.rm(root,{recursive:true,force:true});}

const read = file => fs.readFile(file, 'utf8').then(JSON.parse);
const retained = await read('data/retained-history-review.json');
const reviewed = retained.companies.filter(row => row.status === 'RESTORED_RETAINED_TRADES');
const paris = await loadCompanyCatalog(retained.market);
const replay = await fs.mkdtemp(path.join(os.tmpdir(), 'retained-publication-'));
try {
  const historyDir = path.join(replay, 'history');
  const outputDir = path.join(replay, 'published');
  await fs.mkdir(historyDir);
  for (const row of reviewed) {
    const file = row.storageKey + '.json';
    await fs.copyFile(path.join('data/history', file), path.join(historyDir, file));
  }
  const selected = new Set(reviewed.map(row => row.isin));
  const shares = paris.shares.filter(share => selected.has(share.isin));
  let requests = 0;
  const options = { markets: [{ ...paris, shares }], outputDir, historyDir, retainedReview: retained,
    fetchImpl: async () => { requests++; throw Error('UNEXPECTED_WORKER_REQUEST'); } };
  assert.deepEqual(await publishTestHistory(options), { XPAR: 54 });
  assert.equal(requests, 0);
  const coveragePath = path.join(outputDir, 'coverage.json');
  const initialReport = await fs.readFile(coveragePath, 'utf8');
  const coverage = JSON.parse(initialReport);
  assert(coverage.results.every(row => row.source === 'REVIEWED_RETAINED_ARCHIVE'));
  assert.equal(reviewed.reduce((sum, row) => sum + row.completeOhlcv, 0), 36479);
  assert(coverage.results.reduce((sum, row) => sum + row.records, 0) >= 36479);
  for (const row of reviewed) {
    const file = row.storageKey + '.json';
    assert.deepEqual(await read(path.join(outputDir, file)), await read(path.join(historyDir, file)));
  }
  const first = reviewed[0];
  const localFile = path.join(historyDir, first.storageKey + '.json');
  const original = await read(localFile);
  const caseSet = [
    [{ ...original, instrument: { ...original.instrument, currency: 'USD' } }, /CURRENCY_MISMATCH/],
    [{ ...original, provider: { ...original.provider, metadata: { ...original.provider.metadata, sourceSha256: '0'.repeat(64) } } },
      /RETAINED_PUBLICATION_PROOF_MISMATCH/],
    [{ ...original, coverage: { ...original.coverage, records: original.bars.length - 1 },
      bars: original.bars.filter((_, index) => index !== 1) }, /RETAINED_PUBLICATION_COVERAGE_MISMATCH/],
    [{ ...original, bars: original.bars.map((bar, index) => index === 1 ? { ...bar, volume: bar.volume + 1 } : bar) },
      /spreken elkaar tegen/],
  ];
  for (const [invalid, reason] of caseSet) {
    await fs.writeFile(localFile, JSON.stringify(invalid));
    await assert.rejects(() => publishTestHistory(options), reason);
    assert.equal(await fs.readFile(coveragePath, 'utf8'), initialReport);
    assert.deepEqual(await read(path.join(outputDir, first.storageKey + '.json')), original);
  }
  await fs.unlink(localFile);
  await assert.rejects(() => publishTestHistory(options), /RETAINED_PUBLICATION_ARCHIVE_MISSING/);
  assert.equal(await fs.readFile(coveragePath, 'utf8'), initialReport);
  assert.equal(requests, 0);
  console.log('54 retained Paris histories: 36,479 authentic bars replayed, zero network requests, proof and immutable publication guards PASS');
} finally { await fs.rm(replay, { recursive: true, force: true }); }
