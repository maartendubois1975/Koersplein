import assert from 'node:assert/strict'
const RealDate=Date
global.Date=class extends RealDate{
 static now(){return RealDate.parse('2026-12-30T08:25Z')}
 constructor(...args){super(...(args.length?args:[Date.now()]))}
}
const results=[]
process.env.TOKEN='synthetic'
global.fetch=async(url,opts)=>{
 assert.equal(opts.redirect,'error')
 const code=url.pathname.split('/').at(-1)
 return Response.json({code,open:1,previousClose:1,timestamp:Date.now()/1000-1200})
}
const log=console.log
console.log=(code,result)=>results.push(JSON.parse(result))
await import('./sample.mjs')
assert.equal(results.length,4)
assert(results.every(x=>x.openingPresent&&!x.archiveEligible&&x.previous==='2026-12-29'))
log(results.map(x=>[x.mic,x.previousClose]))
