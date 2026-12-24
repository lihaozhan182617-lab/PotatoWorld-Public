const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1080,height:800}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,600));errors.push(m.text())}})
 const wait=t=>p.waitForTimeout(t)
 const snap=async n=>{await wait(320);await p.screenshot({path:'qa/new-'+n+'.png'})}
 const point=async(x,y)=>p.evaluate(([x,y])=>{
 const c=bookQA.camera,v=c.position.clone().set(-1.713,1.898-y*1.05/768,3.38-x*.72/526).project(c)
 return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 },[x,y])
 await p.goto('http://127.0.0.1:'+(process.argv[2]||4221)+'/room.html?qa&view=mirror')
 await p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle',null,{timeout:11000})
 await snap('mirror')
 const saved=()=>p.evaluate(()=>localStorage.getItem('room33-potato-color'))
 for(let i=0;i<28;i++){
   const xy=await point(122+i%14*28.46,725+Math.floor(i/14)*24)
   await p.mouse.click(...xy)
   assert.equal(await saved(),String(i))
 }
 console.log('28/28 palette clicks')
 await p.reload()
 await p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle')
 assert.equal(await p.evaluate(()=>bookQA.model.parent.getObjectByName('调色板 · 当前颜色').material.color.getHexString()),'ac8f71')

 for(const [x,y,n] of [[179,749,'red'],[264,725,'blue'],[80,735,'orig']]){
  const xy=await point(x,y)
  await p.mouse.move(...xy)
  console.log(n,xy,await p.locator('#label').textContent())
  await p.mouse.click(...xy);await snap(n)
 }
 await p.click('#explore');await wait(1150)
 console.log(await p.evaluate(()=>[bookQA.mode(),!!document.pointerLockElement,bookQA.camera.position.toArray()]))
 const aim=async(x,y,z)=>p.evaluate(([x,y,z])=>{
   const c=bookQA.camera,angles=c.rotation.clone().setFromQuaternion(c.quaternion,'YXZ')
   const d=c.position.clone().set(x,y,z).sub(c.position).normalize()
   document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round((angles.y-Math.atan2(-d.x,-d.z))/.0021),movementY:Math.round((angles.x-Math.asin(d.y))/.0021)}))
 },[x,y,z])
 await aim(-1.713,1.898-749*1.05/768,3.38-207*.72/526);await wait(1100)
 console.log(await p.locator('#hint').textContent())
 await p.keyboard.press('f');await wait(360)
 assert.equal(await saved(),'17')
 await aim(-1.713,1.364,2.956);await wait(850)
 await p.keyboard.down('d');await wait(190);await p.keyboard.up('d');await wait(520);await snap('sidewalk')
 console.log(await p.evaluate(()=>bookQA.camera.position.toArray()))
 await p.keyboard.press('Escape');await wait(340)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
