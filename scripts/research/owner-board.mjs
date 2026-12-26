import {createServer} from 'node:https';
import {X509Certificate} from 'node:crypto';
import {build,render} from './internal-board.mjs';

// No forwarded identity headers, proxy trust or public file root.
function coverageRoutes(rows){
  const data=rows.map(({market,date,total,pairs,noTrades,review,absent})=>{
    if(typeof market!=='string'||!/^[A-Z0-9]{4}$/.test(market)||
      !(date===null||typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date))||
      ![total,pairs,noTrades,review,absent].every(n=>Number.isSafeInteger(n)&&n>=0)||
      total!==pairs+noTrades+review+absent)throw Error('COVERAGE_INVALID');
    return {market,date,total,pairs,noTrades,review,absent};
  });
  const json=JSON.stringify(data);
  const bars=data.map(({market,date,pairs,total},i)=>
    '<g transform="translate(0 '+(i*26+6)+')"><text x="8" y="15">'+market+' '+(date??'—')+
    '</text><rect x="190" width="'+(total?300*pairs/total:0)+'" height="18" fill="#08786b"/>'+
    '<text x="500" y="15">'+pairs+'/'+total+'</text></g>').join('');
  return [
    ['/api/coverage',['application/json',json]],
    ['/data/coverage.json',['application/json',json]],
    ['/charts/coverage.svg',['image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" width="640" height="'+
      (data.length*26+12)+'"><title>Geverifieerde koersparen per sessie</title>'+bars+'</svg>']]
  ];
}
export function ownerBoard({key,cert,ca,owner},html,coverage){
  const routes=new Map([['/',['text/html',html]],...(coverage?coverageRoutes(coverage):[])]);
  const identity=new X509Certificate(owner);
  if(identity.ca||!identity.verify(new X509Certificate(ca).publicKey))
    throw Error('OWNER_CERTIFICATE_REQUIRED');
  const server=createServer({key,cert,ca,requestCert:true,rejectUnauthorized:true,
    minVersion:'TLSv1.3'},(req,res)=>{
    const peer=req.socket.getPeerX509Certificate();
    const allowed=req.socket.authorized && peer?.fingerprint256===identity.fingerprint256 &&
      Date.now()>=identity.validFromDate.getTime() && Date.now()<identity.validToDate.getTime();
    const route=allowed&&req.method==='GET'?routes.get(req.url):null;
    const status=!allowed?403:route?200:404;
    res.writeHead(status,{
      'Content-Type':(route?.[0]??'text/plain')+'; charset=utf-8','Cache-Control':'private, no-store',
      'X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'",
      'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
      'Cross-Origin-Resource-Policy':'same-origin','Connection':'close'
    });
    res.end(route?.[1]??'');
  });
  return server;
}

export async function startOwnerBoard(credentials,args=[]){
  const report=await build(new Date(),args);
  const server=ownerBoard(credentials,render(report),report.coverage);
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>resolve(server));
  });
}
