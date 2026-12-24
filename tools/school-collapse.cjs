const {chromium}=require('playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict')
const out='qa/school-collapse'
fs.mkdirSync(out,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server']})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[],report={chrome:browser.version(),errors}
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>localStorage.setItem('room33-eclipse-v1','divine'))
 await page.goto('http://127.0.0.1:'+process.argv[2]+'/school/index.html?qa')
 await page.waitForFunction(()=>window.sandboxStats?.().frames>5,null,{timeout:60000})
 report.gpu=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'})
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k)
 const snap=label=>page.screenshot({path:out+'/'+label+'.png'})
 await key('v');await key('Space')
 await page.evaluate(()=>{testRoom.pos.set(99,24,612);testRoom.vel.setScalar(0);testRoom.aim(0,-.21);document.querySelector("#hint").hidden=true})
 await wait(250)
 await snap('intact')
 report.cases=await page.evaluate(()=>{
  const {w}=testRoom,b=w.buildings.find(b=>b.id===5)
  const select=(role,level)=>b.cells.filter(c=>c.block?.role===role&&c.block.level===level)
  const strike=(c,power)=>w.hit({p:c.center.clone(),c},c.center.clone().set(0,0,1),power,.01)
  const cases={}
  const column=select('column',0)[0]
  strike(column,2);cases.weak=column.state;w.reset()
  const pane=b.cells.find(c=>!c.block&&'窗玻'.includes(c.mat))
  if(pane){strike(pane,1);cases.glass=pane.state;w.reset()}
  for(const level of [4,0]){
   const posts=select('column',level).filter(c=>c.block.bay<=3)
   posts.forEach(c=>strike(c,8))
   w.step(.016)
   const lost=b.cells.filter(c=>c.failing)
   cases[level]={...w.stats,targets:posts.length,above:lost.filter(c=>c.block?.level>level).length,opposite:lost.filter(c=>c.block?.bay>6).length}
   w.reset()
  }
  const posts=select('column',0)
  posts.forEach(c=>strike(c,8));w.step(.016);cases.full=w.stats
  w.reset()
  posts.filter(c=>c.block.bay<=3).forEach(c=>strike(c,8))
  return cases
 })
 await wait(780);await snap('fall')
 await wait(3750);await snap('ruins')
 report.after=await page.evaluate(()=>sandboxStats())
 await key('r');await key('v');await key('Space');await wait(200)
 await page.evaluate(()=>{
  const {w,pos,vel}=testRoom
  pos.set(99,32,622);vel.setScalar(0);testRoom.aim(0,-.31)
  const wing=w.buildings.find(b=>b.id===5)
  for(const c of wing.cells.filter(c=>c.block?.role==='column'&&c.block.level===0)){
   w.hit({p:c.center.clone(),c},c.center.clone().set(0,0,1),8,.01)
  }
 })
 await wait(1600);await snap('progressive')
 report.mid=await page.evaluate(()=>sandboxStats())
 await page.waitForFunction(()=>{const s=sandboxStats();return !s.pending&&!s.simple&&s.chainBroken>500},null,{timeout:24000})
 await wait(5500);await snap('full')
 report.full=await page.evaluate(()=>sandboxStats())
 assert(report.full.bodies<=125&&report.full.secondary>0)
 await key('r');await wait(250);report.reset=await page.evaluate(()=>sandboxStats())
 fs.writeFileSync(out+'/collapse.json',JSON.stringify(report,null,2))
 console.log(report.cases,report.after.secondary)
 assert(report.cases.weak<3&&report.cases.glass===3)
 assert(report.cases[0].above>0&&report.cases[0].opposite===0)
 assert(report.cases[0].failedCount>report.cases[4].failedCount)
 assert(report.cases.full.failedCount>report.cases[0].failedCount)
 assert(report.after.chainBroken>0&&report.after.bodies<=125)
 for(const k of ['broken','pending','secondary','failedCount','chainBroken','simple','bodies','rest'])assert.equal(report.reset[k],0)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
