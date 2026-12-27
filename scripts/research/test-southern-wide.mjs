import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {preflight} from './business-rights.mjs';
import {regionalSheet} from './regional-wide.mjs';
import {wide} from './market-wide-sessions.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const now=new Date('2026-12-20T12:00Z'),inputs={};
const root='https://www.bse-sofia.bg/en/',dispatch=root+'dashboard/dispatcher/';
for(const date of ['2026-12-17','2026-12-18']){
  const day=date.replaceAll('-',''),start=Date.parse(date)/1000;
  for(const city of ['madrid','sofia']){
    const raw=readFileSync('data/euronext-'+city+'.json');
    const {mic,shares}=JSON.parse(raw),product=mic+':day';
    const source=preflight(mic,product,date).source.replace('{date}',date);
    const files={},record={market:mic,product,session:date,source,inventory:hash(raw),files:{}};
    function add(key,url,data,post=null){
      const bytes=Buffer.from(typeof data==='string'?data:JSON.stringify(data));
      files[key]=bytes.toString('base64');
      record.files[key]={url,sha256:hash(bytes),post};
    }
    const segment='Premium Equities Segment',names=['code','volume','currency','high','low','last'];
    const tables=['BSE MAIN MARKET – '+segment,'BSE MAIN MARKET – Standard Equities Segment',
      'BASE ALTERNATIVE MARKET – Equities Segment'].map(table_name=>({table_name,names,data:[]}));
    for(const [i,{isin,symbol}] of shares.entries()){
      if(i===0) continue;
      if(mic==='XMAD'){
        add(isin,source.replace('{isin}',isin).replaceAll('{yyyymmdd}',day),{
          details:{tradingSystem:'SIBE',isin,ticker:i===1?'INVALID':symbol},
          params:{isin,type:'V',from:day,to:day},hasMoreResults:false,totalResults:1,
          data:[{date:day,low:1,high:3,last:2,close:2,volume:i===2?0:10,turnover:i===2?0:20}]});
      }else{
        tables[0].data.push([symbol,10,'EUR',3,1,2]);
        add('profile-'+symbol,dispatch,{1:{result:{data:Object.entries({'BSE Code':symbol,
          'ISIN Code':isin,'Security Type':'shares','Market':'BSE Main Market','Trading currency':'EUR',
          'Market segment':segment})}}},{'profilmarketinfo_1[parameters][code]':symbol,
          'profilmarketinfo_1[parameters][language]':'en','profilmarketinfo_1[frequency]':'0'});
        add('chart-'+symbol,root+'get/charts/history?symbol='+encodeURIComponent(symbol)+
          '&resolution=1D&from='+start+'&to='+(start+86400)+'&countback=1',
          {s:'ok',t:[start],o:[2],h:[3],l:[1],c:[2],v:[i===1?0:i===2?9:10]});
      }
    }
    if(mic==='XBUL'){
      add('session.html',source,'Trading Session Results '+date);
      add('session.json',dispatch,{1:{result:{tables}}},{'sessionresults_1[parameters][language]':'en',
        'sessionresults_1[parameters][type]':'SESS','sessionresults_1[parameters][sessdate]':date,
        'sessionresults_1[frequency]':'0'});
    }
    if(mic==='XBUL'){
      function reject(key,value){
        const changed=structuredClone(record),raw=Buffer.from(JSON.stringify(value));
        changed.files[key].sha256=hash(raw);
        const bytes=Buffer.from(JSON.stringify({...files,[key]:raw.toString('base64')}));
        changed.sha256=hash(bytes);
        assert.throws(()=>regionalSheet(mic,date,bytes,changed,now),/SOUTHERN_INPUT/);
      }
      const base=tables[2];
      for(const patch of [
        {table_name:'BASE ALTERNATIVE MARKET – Special Purpose Vehicles Segment'},
        {names:[...names,'code']},
        {data:[tables[0].data[0]]}
      ]) reject('session.json',{1:{result:{tables:[...tables.slice(0,2),{...base,...patch}]}}});
      reject('chart-'+shares[1].symbol,{s:'no_data',t:[start]});
    }
    const bytes=Buffer.from(JSON.stringify(files));
    record.sha256=hash(bytes);
    inputs[mic+'@'+date]={bytes,record};
    for(const patch of [{url:'invalid'},{sha256:'bad'},{post:{date:'wrong'}}]){
      const changed=structuredClone(record);
      Object.assign(Object.values(changed.files)[0],patch);
      assert.throws(()=>regionalSheet(mic,date,bytes,changed,now),/SOUTHERN_INPUT/);
    }
  }
}
const {summary}=await wide(now,{},inputs);
for(const mic of ['XMAD','XBUL']) for(const s of summary.markets[mic].sessions){
  assert.equal(s.evidence.archiveWrite,false);
  assert.deepEqual(s.counts,mic==='XMAD'?{MISSING_SOURCE:1,IDENTITY_REVIEW:1,ZERO_VOLUME_REVIEW:1,OPEN_MISSING:118}:
    {MISSING_SOURCE:1,VOLUME_UNCONFIRMED:1,VOLUME_CONFLICT:1,OFFICIAL_PAIR_UNPROVEN:155});
}
