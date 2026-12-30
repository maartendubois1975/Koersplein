import {check} from './morning.mjs'
import {readFileSync} from 'node:fs'
import {latestClosedSession} from '../history/trading-calendar.mjs'
import {euronextProviderMic} from '../history/providers/euronext-live.mjs'
const token=process.env.TOKEN
delete process.env.TOKEN
const start=Date.now()
if(start<Date.parse('2026-12-30T08:20Z')||start>=Date.parse('2026-12-30T10:59Z')){
 console.log('OUTSIDE_TEST_WINDOW')
 process.exit(0)
}
if(!token||token==='demo')process.exit(1)
for(const [code,mic,isin] of [['ASML.AS','XAMS','NL0010273215'],['MC.PA','XPAR','FR0000121014'],['KBC.BR','XBRU','BE0003565737'],['PKO.WAR','XWAR']]){
 try{
  let ref
  if(isin){
   const date=latestClosedSession(mic,new Date(start))
   const data=JSON.parse(readFileSync('data/daily-sessions/'+mic+'/'+date+'.json'))
   const matches=data.results.filter(r=>r.mic===mic&&r.isin===isin&&r.symbol===code.split('.')[0])
   const r=matches[0]
   if(data.market===mic&&data.session===date&&matches.length===1&&r.provider==='euronext-live'&&r.status==='TRADED'&&r.bar.date===date&&r.sourceUrl==='https://live.euronext.com/en/ajax/getHistoricalPricePopup/'+isin+'-'+euronextProviderMic(mic))ref={mic,code,date,close:r.bar.close}
  }
  const url=new URL('https://eodhd.com/api/real-time/'+code)
  url.search=new URLSearchParams({api_token:token,fmt:'json'})
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!res.ok){console.log(code,res.status);break}
  let bytes=Buffer.alloc(0)
  for await(const chunk of res.body){
   if(bytes.length+chunk.length>65536)throw Error()
   bytes=Buffer.concat([bytes,chunk])
  }
  console.log(code,JSON.stringify(check(code,JSON.parse(bytes),ref)))
 }catch{console.log(code,'UNAVAILABLE')}
}
