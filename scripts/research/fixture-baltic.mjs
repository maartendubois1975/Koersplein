import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {markets} from '../history/providers/baltic-session.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const encode=s=>Buffer.from(s).toString('base64');
const base='https://nasdaqbaltic.com/statistics/en/';
export function fixture(date){
  const record={session:date,inventories:{},pages:[]},packet={pages:[]};
  let list='';
  for(const [code,[mic,city]] of Object.entries(markets)){
    const raw=readFileSync('data/euronext-'+city.toLowerCase()+'.json');
    record.inventories[mic]=hash(raw);
    for(const [i,{isin,symbol}] of JSON.parse(raw).shares.entries()){
      const path='instrument/'+isin+'/trading?date='+date;
      const link='<a class="compname" href="/statistics/en/'+path+'">'+symbol+'</a>';
      const trades=i===0?0:3,volume=i===0?0:1200;
      list+='<tr>'+['',link,'2','','','','',trades,volume,'','','','',code].map(x=>'<td>'+x+'</td>').join('')+'</tr>';
      if(i===1) continue;
      const page='('+date.split('-').reverse().join('.')+') '+city+' market | First North shares '+
        (i===2?'MISMATCH':symbol)+' | ISIN '+isin+' 2 EUR 0% High 3 Low 1 Open 2 Trades '+trades+
        ' Volume '+(i===3?9:volume)+' Turnover 2400';
      packet.pages.push(encode(page));
      record.pages.push({mic,isin,url:base+path,sha256:hash(page)});
    }
  }
  packet.list=encode(list);
  record.list={url:base+'shares?date='+date,sha256:hash(list)};
  const bytes=Buffer.from(JSON.stringify(packet));
  record.sha256=hash(bytes);
  return {bytes,record};
}
