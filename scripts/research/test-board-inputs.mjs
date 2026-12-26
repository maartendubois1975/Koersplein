import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {build,render} from './internal-board.mjs';
import {fixture} from './fixture-baltic.mjs';
import {orderBooks,currencies} from './nordic-wide.mjs';
import {preflight} from './business-rights.mjs';
import {readWideInputs} from './market-wide-sessions.mjs';

const root=mkdtempSync(tmpdir()+'/board-batch-');
const hash=b=>createHash('sha256').update(b).digest('hex');
const dates=['2026-12-17','2026-12-18'],args=[];
function add(id,{bytes,record}){
  const file=root+'/'+id;
  writeFileSync(file,bytes);
  if(record)writeFileSync(file+'.json',JSON.stringify(record));
  args.push(id+'='+file);
}
try{
  for(const date of dates){
    add('BALT@'+date,fixture(date));
    for(const [market,city,segment] of [['XZAG','zagreb','RP'],['XLJU','ljubljana','A']]){
      const catalog=readFileSync('data/euronext-'+city+'.json');
      const product=market+':day';
      const source=preflight(market,product,date).source.replace('{date}',date);
      const header='date,mic,segment,symbol,isin,model,open_price,high_price,low_price,close_price,trade_date,num_trades,volume,turnover,security_class,security_type,price_currency,turnover_currency';
      const rows=JSON.parse(catalog).shares.map(s=>[date,market,segment,s.symbol,s.isin,'CT',10,13,9,12,date,2,100,1100,'EQTY','ORD-SHARE','EUR','EUR'].join(','));
      const bytes=Buffer.from([header,...rows].join('\n'));
      add(market+'@'+date,{bytes,record:{market,product,session:date,inventory:hash(catalog),source,sha256:hash(bytes)}});
    }
  }
  for(const [mic,currency] of Object.entries(currencies)){
    const {books}=orderBooks(mic);
    const rows=dates.flatMap(date=>Array.from(books.values(),x=>({
      mic:x.market,date,segment:x.segment,symbol:x.symbol,book:x.book,isin:x.isin,currency,
      kind:'OFFICIAL_DAY',open:'11.327',close:'12.387',volume:'100'
    })));
    for(const row of rows){
      const {date,mic,book,segment,isin,symbol,currency}=row;
      const identity={date,mic,book,segment,isin,symbol,currency};
      row.auction={...identity,type:'OPENING_AUCTION',state:'EXECUTED',quantity:1,value:row.open};
      row.gcf={...identity,feed:'GCF',type:'ORDER_BOOK_SUMMARY',transition:'POST_TRADE',field:'OFFICIAL_CLOSE',value:row.close};
    }
    add(mic,{bytes:Buffer.from(JSON.stringify(rows))});
  }
  assert.throws(()=>readWideInputs([...args,args[0]]),/DUPLICATE_INPUT/);
  const now=new Date('2026-12-20T08:00Z');
  const report=await build(now,args);
  const sessions=report.coverage.filter(s=>s.input);
  assert.equal(sessions.length,18);
  assert.equal(sessions.reduce((n,s)=>n+s.input.candidates,0),2406);
  assert.ok(sessions.every(s=>!s.pairs&&!s.input.archiveWrite));
  assert.equal(report.newPairs,0);
  assert.ok(report.rows.some(r=>r.book&&r.segment));
  assert.ok(report.rows.some(r=>r.status==='OFFICIAL_CLOSE_UNPROVEN'));
  const page=render(report);
  assert.ok(!page.includes(root)&&!page.includes('11.327')&&!page.includes('12.387'));
  if(process.env.BOARD_BROWSER_TEST==='1'){
    const {chromium}=process.getBuiltinModule('module').createRequire(import.meta.url)('playwright');
    const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
    try{
      const tab=await browser.newPage();
      await tab.route('**/*',r=>r.request().url()==='https://board.invalid/'
        ?r.fulfill({contentType:'text/html',body:page}):r.abort());
      await tab.goto('https://board.invalid/');
      assert.equal(await tab.locator('#historyRows tr').count(),31);
      await tab.locator('summary').nth(1).click();
      const choice=tab.locator('#historyRows select').first();
      await choice.selectOption({index:1});
      assert.equal(await tab.inputValue('#state'),'gap');
      assert.ok(await tab.inputValue('#day'));
      assert.ok(await tab.locator('#list tr').count());
      await tab.reload();
      await tab.selectOption('#reason','PAIR_REQUIRES_PROOF',{timeout:5000});
      assert.match(await tab.locator('#total').innerText(),/^2406 regels · 0 paren/);
      for(const code of ['OPEN_MATCH_REQUIRES_PROOF','CLOSE_MATCH_REQUIRES_PROOF']){
        await tab.selectOption('#reason',code);
        assert.ok(await tab.locator('#list tr').count());
        assert.match(await tab.locator('#total').innerText(),/· 0 paren/);
      }
      await tab.selectOption('#reason','OFFICIAL_CLOSE_UNPROVEN');
      assert.ok(await tab.locator('#list tr').count());
    }finally{await browser.close()}
  }
  writeFileSync(root+'/XZAG@'+dates[0],'invalid');
  await assert.rejects(build(now,args),/REGIONAL/);
}finally{
  rmSync(root,{recursive:true});
}
