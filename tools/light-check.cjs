const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await p.addInitScript(()=>{
   const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(dest,...params){
     if(dest===this.context.destination){
       if(!window.meter){
         window.meter=this.context.createAnalyser()
         meter.fftSize=4096
       }
       connect.call(this,meter)
     }
     return connect.call(this,dest,...params)
   }
 })
 const errors=[]
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,480));errors.push(m.text())}})
 await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa')
 await p.waitForFunction(()=>window.bookQA?.life?.lighting.ready&&document.querySelector('canvas').dataset.decor==='ready')
 const shot=async name=>{await p.waitForTimeout(180);await p.screenshot({path:'qa/light/'+name+'.png'})}
 fs.mkdirSync('qa/light',{recursive:true})
 await p.keyboard.press('h')
 const button=async id=>p.evaluate(id=>document.querySelector(id).click(),id)
 for(const phase of ['星夜','清晨','正午','黄昏','星夜']){
   await button('[data-phase="'+phase+'"]')
   await shot(phase)
 }
 const rms=async()=>{
   await p.waitForTimeout(1500)
   return p.evaluate(()=>{
     const x=new Float32Array(meter.fftSize)
     meter.getFloatTimeDomainData(x)
     return Math.sqrt(x.reduce((sum,f)=>sum+f*f,0)/x.length)
   })
 }
 const dry=await rms();
 await button('#rain');await shot('rain')
 const wet=await rms()
 await button('#ambient')
 const quiet=await rms()
 console.log('levels',{dry,wet,quiet})
 assert(wet>dry*1.5&&quiet<wet*.1)
 await button('#ambient');await button('#rain')
 await button('#ceiling');await shot('ceiling');await button('#ceiling')
 await p.keyboard.press('h')
 const aim=async(name,offset=0)=>p.evaluate(([name,offset])=>{
   const {model,camera}=bookQA,m=model.getObjectByName(name)
   const point=m.position.clone().set(0,offset,0);m.localToWorld(point);point.project(camera)
   return [(point.x+1)*innerWidth/2,(1-point.y)*innerHeight/2]
 },[name,offset])
 await p.evaluate(()=>{let c=bookQA.camera;c.position.set(.79,1.32,1.23);c.lookAt(1.16,.863,.38);window.dispatchEvent(new Event('resize'))})
 await shot('desk')
 const xy=await aim('青瓷阅读灯',.16)
 for(const level of ['明亮','关','微光','阅读']){
   await p.mouse.move(...xy)
   console.log(xy,await p.locator('#label').textContent())
   await p.mouse.click(...xy);await p.mouse.move(5,5);await shot(level)
   assert.equal(await p.locator('#lamp').textContent(),'台灯 · '+level)
 }
 await p.evaluate(()=>{let c=bookQA.camera;c.position.set(0,1.32,2.5);c.lookAt(0,2.39,2.985);window.dispatchEvent(new Event('resize'))})
 await shot('off')
 await p.mouse.click(720,450)
 await shot('on')
 assert.equal(await p.locator('#ceiling').textContent(),'顶灯 · 开')
 await p.click('#menuKey');await shot('menu')
 await p.click('#ambient');assert.equal(await p.locator('#ambient').getAttribute('aria-pressed'),'false')
 await p.click('[data-view=mirror]')
 await p.waitForFunction(()=>document.querySelector('canvas').dataset.view==='mirror')
 await shot('mirror')
 await p.click('#explore');await p.waitForTimeout(500)
 await p.keyboard.press('v');await p.waitForTimeout(520)
 await p.keyboard.press('r');await p.waitForFunction(()=>bookQA.walk.landed)
 await shot('land')
 const [x,h,z,scale]=await p.evaluate(()=>bookQA.life.lighting.foot.toArray())
 console.log('grounded',{x,h,z,scale})
 assert(h<.04&&h>-.04&&scale>0)
 console.log(await p.evaluate(()=>[bookQA.renderer.info.memory,bookQA.entries.length,bookQA.model.parent.children.filter(o=>o.isLight).length]))
 assert.deepEqual(errors,[])
}finally{await b.close()}
})()
