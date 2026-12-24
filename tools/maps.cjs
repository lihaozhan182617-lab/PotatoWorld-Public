const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
async function test(){
 const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 p.setDefaultTimeout(30000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,500))}})
 const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k)
 const ready=()=>p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.decor==='ready')
 const school=()=>p.waitForFunction(()=>window.sandboxStats?.().frames>3)
 const origin='http://127.0.0.1:'+process.argv[2]
 const room=async()=>{
  await press('Escape');await p.click('#room');await ready();await wait(350)
 }
 const state=()=>p.evaluate(()=>({p:bookQA.camera.position.toArray(),q:bookQA.camera.quaternion.toArray(),lights:bookQA.life.lighting.snapshot(),walk:bookQA.walk.snapshot()}))
 await p.goto(origin+'/room.html?qa&view=lower')
 await ready();await wait(1200)
 await p.evaluate(()=>{
  localStorage.setItem('room33-look-v1',JSON.stringify({hat:'草帽',coat:'水手服',back:'小书包'}))
  localStorage.setItem('room33-potato-color','17')
 })
 await p.click('#menuKey');for(const id of ['rain','ceiling','lamp','ambient'])await p.click('#'+id)
 await p.click('[data-phase="黄昏"]');await p.click('#menuKey')
 const original=await state()
 const pt=await p.evaluate(()=>{
  const {model,camera}=bookQA,o=model.getObjectByName('学校')
  o.geometry.computeBoundingBox()
  const v=o.localToWorld(o.geometry.boundingBox.getCenter(camera.position.clone())).project(camera)
  return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,o.visible,o.type,o.material.type,o.geometry.attributes.position.count]
 })
 console.log('学校',pt)
 await p.mouse.move(pt[0],pt[1]);await wait(300)
 console.log('label',await p.textContent('#label'))
 await p.screenshot({path:'qa/maps-entry.png'})
 assert.match(await p.textContent('#label'),/学校/)
 await p.mouse.click(pt[0],pt[1]);await school()
 for(const k of ['2','f','c','x','t','g'])await press(k)
 await p.mouse.click(510,360);await p.mouse.click(510,360);await wait(450)
 assert(await p.evaluate(()=>{const s=sandboxStats();return !s.divine&&!s.weapon&&!s.eye&&!s.attack&&!s.dive&&!s.broken&&s.H===5}))
 await p.screenshot({path:'qa/maps-visit.png'})
 await press('p');await press('b')
 assert(await p.evaluate(()=>JSON.parse(localStorage['room33-selfies-v1'])[0].src.startsWith('data:image/jpeg')))
 await press('p');await room()
 assert.deepEqual(await state(),original)
 console.log('visit, album and lighting PASS')
 await p.evaluate(()=>localStorage.setItem('room33-eclipse-v1','divine'))
 await p.click('#explore');await p.waitForFunction(()=>bookQA.walk.walking());await wait(1100)
 await press('v');await wait(1000);await press('Tab');await wait(300)
 const before=await state();console.log(before.walk);assert(before.walk.third)
 await p.click('#school');await school()
 await press('2');await press('x');await wait(300)
 assert(await p.evaluate(()=>{const s=sandboxStats();return s.divine&&s.weapon&&s.eye&&s.H===12}))
 await p.setViewportSize({width:1040,height:720});await wait(300);await p.screenshot({path:'qa/maps-divine.png'})
 await room()
 assert.deepEqual(await state(),before)
 await p.click('#resume');await p.waitForFunction(()=>bookQA.walk.walking());await wait(300)
 assert(await p.evaluate(()=>bookQA.walk.third))
 console.log('divine and exploration PASS');assert.deepEqual(errors,[])
 await press('v');await wait(900);await press('Tab');await wait(350)
 const first=await state();assert(!first.walk.third)
 await p.click('#school');await school()
 await p.mouse.click(480,370);await p.waitForFunction(()=>sandboxStats().audio==='running')
 await p.evaluate(()=>document.exitPointerLock())
 await p.waitForFunction(()=>sandboxStats().paused&&sandboxStats().audio==='suspended')
 await p.evaluate(()=>localStorage.setItem('spud-quality','2'));await p.reload();await school()
 const memory=async()=>{
  // Compare the same fixed quality and warmed frame range, including the first shadow pass.
  await p.waitForFunction(()=>sandboxStats().frames>=90&&sandboxStats().quality===1)
  return p.evaluate(()=>{const s=sandboxStats();return [s.geometries,s.textures,document.querySelectorAll('canvas').length]})
 }
 const counts=await memory()
 await room();assert.deepEqual(await state(),first)
 await press('Tab');await p.click('#school');await school()
 assert.deepEqual(await memory(),counts)
 await room()
 console.log('first person, audio, reload, resources PASS',counts)
 assert.deepEqual(errors,[])
 await p.route('**/school/campus.json',r=>r.abort())
 await press('Tab');await p.click('#school')
 await p.waitForSelector('#failed:visible')
 await p.click('#failed a:last-child');await ready()
 assert.deepEqual(await state(),first)
 console.log('missing map recovery PASS (expected aborted fetch above)')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})





