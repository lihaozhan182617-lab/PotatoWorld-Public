const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function run(){
 const server=await (await import("vite")).preview({preview:{host:"127.0.0.1",port:4197}});process.argv[2]=server.httpServer.address().port; console.log(process.argv[2]); const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1040,height:670}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,160));errors.push(m.text())}})
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const shot=name=>page.screenshot({path:'qa/book-'+name+'.png'})
 const wait=async state=>page.waitForFunction(s=>document.querySelector('canvas').dataset.state===s,state,{timeout:45000})
 await page.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa',{timeout:60000})
 await wait('idle')
 await page.waitForFunction(()=>bookQA.renderer.domElement.dataset.decor==='ready'&&bookQA.quality.stats()[0]>0)
 await shot('room')
 const stats=()=>page.evaluate(()=>({...bookQA.renderer.info.memory,entries:bookQA.entries.length}))
 const cold=await stats()
 console.log('ready',cold)
 assert.equal(cold.entries,45)
 const pos=id=>page.evaluate(id=>{
   const {entries,camera}=bookQA
   const e=entries.find(e=>e.slot.id===id)
   const v=e.group.position.clone().set(0,0,e.depth/2-.001).applyQuaternion(e.rotation).add(e.base).project(camera)
   return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
 },id)
 const view=async v=>{
   await page.click('#menuKey');await page.locator('[data-view="'+v+'"]', {hasText:/./}).last().click()
   await page.waitForFunction(v=>document.querySelector('canvas').dataset.view===v,v)
   await wait('idle')
 }
 const tests=[['lower','浪客行 · 01'],['rock','剑风传奇 · 05'],['upper','人类简史'],['lower','浪客行 · 01']]
 const session=await page.context().newCDPSession(page)
 async function listeners(){
   const counts=[]
   for(const expression of ['window','document.querySelector("canvas")','...document.querySelectorAll("button")','document.querySelector("#detail")']){
     const {result}=await session.send("Runtime.evaluate",{expression:'['+expression+'].map(el=>Object.values(getEventListeners(el)).flat().length)',includeCommandLineAPI:true,returnByValue:true})
     counts.push(...result.value)
   }
   return counts
 }
 const picked=[]
 for(const shelf of ['lower','upper','rock']){
   await view(shelf)
   const hits=await page.evaluate(shelf=>{
     const {entries,camera}=bookQA, canvas=document.querySelector('canvas')
     return entries.filter(e=>e.slot.side===shelf).map(e=>{
       const p=e.base.clone().set(0,0,e.depth/2-.001).applyQuaternion(e.rotation).add(e.base).project(camera)
       const clientX=(p.x+1)*innerWidth/2, clientY=(1-p.y)*innerHeight/2
       canvas.dispatchEvent(new PointerEvent('pointermove',{clientX,clientY,pointerType:'mouse'}))
       const label=document.querySelector('#label')
       const ok=!label.hidden && label.textContent===e.book.title && Math.abs(p.x)<1 && Math.abs(p.y)<1
       canvas.dispatchEvent(new PointerEvent('pointerleave'))
       return [e.slot.id,ok]
     })
   },shelf)
   picked.push(...hits)
   console.log('spines',shelf,hits.length,hits.filter(h=>!h[1]))
 }
 await view('room')
 await page.keyboard.press('Shift');
 let initial,listenerStart
 console.log('warm',await stats())
 let index=0
 for(const [v,id] of [...tests,...tests,...tests]){
   // Exercise animated transitions first. Then compare two deterministic routes
   // without transient frustum or LOD differences during camera movement.
   if(index===tests.length)await page.emulateMedia({reducedMotion:'reduce'})
   if(index&&index%tests.length===0){
     await page.setViewportSize({width:1040,height:670});await view('room')
     if(index===tests.length*2){initial=await stats();listenerStart=await listeners()}
   }
   if(index%tests.length===2)await page.setViewportSize({width:1280,height:800})
   await view(v);await shot(v+index)
   const pt=await pos(id);console.log(id,pt)
   const pose=()=>page.evaluate(()=>[...bookQA.camera.matrixWorld.elements,...bookQA.camera.projectionMatrix.elements])
   const before=await pose()
   await page.mouse.move(...pt)
   await page.waitForTimeout(260)
   console.log('hover',await page.locator('#label').textContent())
   await page.mouse.click(...pt)
   await wait('selected')
   assert.equal(await page.evaluate(()=>bookQA.entries.find(e=>e.sel>0)?.slot.id),id)
   await page.waitForFunction(()=>bookQA.entries.some(e=>e.sel===1))
   await shot('focus'+index)
   const center=await page.evaluate(()=>[innerWidth/2,innerHeight/2])
   await page.mouse.click(...center)
   await page.waitForSelector('#detail.is-open',{timeout:5000})
   await page.waitForTimeout(1150)
   await shot('detail'+index)
   assert(await page.locator('#posterImg').evaluate(i=>i.naturalWidth>0))
   if(id==='浪客行 · 01')assert(await page.locator('video').first().evaluate(v=>!v.paused&&v.currentTime>0))
   const title=await page.locator('#detailTitle').textContent()
   await page.click('#nextBtn')
   assert.notEqual(await page.locator('#detailTitle').textContent(),title)
   await page.keyboard.press('ArrowLeft')
   assert.equal(await page.locator('#detailTitle').textContent(),title)
   if(index%2)await page.keyboard.press('Escape');else await page.click('#closeBtn')
   await wait('idle');await page.waitForTimeout(760)
   assert.equal(await page.locator('video').count(),0)
   assert.deepEqual(await pose(),before)
   assert(await page.evaluate(()=>bookQA.entries.every(e=>e.group.position.equals(e.base)&&e.group.quaternion.equals(e.rotation))))
   console.log('restored',await stats());index++
 }
 await page.setViewportSize({width:1040,height:670});await view('room')
 const listenerEnd=await listeners()
 assert.deepEqual(listenerStart,listenerEnd)
 assert.equal(picked.filter(h=>h[1]).length,45)
 assert.deepEqual(await stats(),initial)
 assert.deepEqual(errors,[])
 fs.writeFileSync('qa/books.json',JSON.stringify({tests,cold,picked,listenerStart,listenerEnd,initial,final:await stats(),errors},null,2))
 }finally{await browser.close();await server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})



