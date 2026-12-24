const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:960,height:680}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,250))}})
 await p.goto('http://127.0.0.1:'+(process.argv[2]||4221)+'/room.html?qa&view=mirror')
 await p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle')
 const pose=()=>p.evaluate(()=>bookQA.camera.position.toArray())
 const sleep=t=>p.waitForTimeout(t)
 const orig=await pose()
 const samples=await p.evaluate(async()=>{
   const {model,renderer}=bookQA
   const o=model.parent.getObjectByName('小土豆')
   const values=[]
   const end=performance.now()+4200
   while(performance.now()<end){
     await new Promise(r=>setTimeout(r,40))
     const u=renderer.properties.get(o.material).uniforms
     values.push([o.position.y,o.rotation.x,u.blink.value,u.flutter.value])
   }
   return values[0].map((_,i)=>Math.max(...values.map(v=>v[i]))-Math.min(...values.map(v=>v[i])))
 })
 console.log('idle ranges',samples)
 assert(samples[0]>.015&&samples[1]>.07&&samples[2]>.25&&samples[3]>1)
 assert.deepEqual(await pose(),orig)
 await p.click('#explore');await sleep(1100)
 const face=async pitch=>{
  await p.evaluate(x=>{
    const c=bookQA.camera,a=c.rotation.clone().setFromQuaternion(c.quaternion,'YXZ')
    document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round((a.y+Math.PI/2)/.0021),movementY:Math.round((a.x-x)/.0021)}))
  },pitch)
  await sleep(690)
 }
 const fly=async k=>{
  const start=await pose()
  await p.keyboard.down(k);await sleep(430);await p.keyboard.up(k);await sleep(620)
  const diff=(await pose()).map((v,i)=>v-start[i]);console.log(k,diff);return diff
 }
 await face(.58)
 const up=await fly('w')
 assert(up[0]>.12&&up[1]>.09&&Math.abs(up[1]/up[0]-Math.tan(.58))<.01)
 assert((await fly('s'))[1]<-.09)
 await face(-.58)
 assert((await fly('w'))[1]<-.09)
 assert(Math.abs((await fly('a'))[1])<.004)
 assert((await fly('q'))[1]>.1)
 assert((await fly('e'))[1]<-.1)
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await b.close()}
})()
