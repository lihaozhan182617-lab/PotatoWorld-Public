const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
  for(let i=0;i<5;i++){
   const p=await b.newPage({viewport:{width:1600,height:900}})
   const c=await p.context().newCDPSession(p)
   await c.send('Network.enable')
   await c.send('Network.setCacheDisabled',{cacheDisabled:true})
   await c.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:2500000,uploadThroughput:1250000})
   p.on('pageerror',e=>console.log('error',e.message))
   await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa',{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.state==='idle'&&window.bookQA?.entries.length===45)
   const first=await p.evaluate(()=>({ms:Math.round(performance.now()),bytes:performance.getEntriesByType('resource').filter(r=>r.responseEnd>0&&!r.name.startsWith('blob:')).reduce((n,r)=>n+r.transferSize,0)}))
   await p.waitForFunction(()=>document.querySelector('canvas').dataset.decor==='ready')
   console.log('cold',i+1,first,'decor ms',await p.evaluate(()=>Math.round(performance.now())))
   await p.close()
  }
  const p=await b.newPage()
  await p.route('**/decor.bin',r=>r.abort(),{times:1})
  await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa')
  await p.click('#retryDecor',{timeout:12000})
  await p.waitForFunction(()=>document.querySelector('canvas').dataset.decor==='ready')
  assert.equal(await p.evaluate(()=>bookQA.entries.length),45)
  console.log('retry OK')
 }finally{await b.close()}
})()
