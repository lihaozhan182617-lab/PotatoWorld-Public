const {chromium}=require('playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict')
const out='qa/school-checks'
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
 const stats=()=>page.evaluate(()=>sandboxStats())
 for(const n of [1,3,2,0]){
  await page.selectOption('#quality',{index:n},{force:true})
  await wait(170)
  report['q'+n]=await stats()
  if(n)assert.equal(report['q'+n].quality,n-1)
 }
 const shot=label=>page.screenshot({path:out+'/'+label+'.png'})
 await shot('normal')
 await page.mouse.click(440,200);await page.waitForFunction(()=>!!document.pointerLockElement)
 await key('Space');await key('v')
 await page.evaluate(()=>{testRoom.pos.set(99,32,622);testRoom.vel.setScalar(0);testRoom.aim(0,-.31)})
 await wait(280);await shot('aerial')
 await key('r')
 for(let i=0;i<30;i++){
  await page.evaluate(()=>{const w=testRoom.w,c=w.buildings.find(b=>b.id===5).cells[0];w.hit({p:c.center.clone(),c},c.center.clone().set(0,0,1),7,3)})
  await wait(60);await key('r');await wait(45)
  const v=await stats()
  if(i===0||i===29)report['cycle'+i]=v
  assert.equal(v.broken+v.pending+v.bodies+v.rest+v.simple,0)
 }
 assert.equal(report.cycle0.geometries,report.cycle29.geometries)
 assert.equal(report.cycle0.textures,report.cycle29.textures)
 fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));assert.deepEqual(errors,[])
 console.log('PASS quality, reset x30',report.cycle29.geometries,report.cycle29.textures)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
