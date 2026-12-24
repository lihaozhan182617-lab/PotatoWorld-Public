// Run from web with node tools/dragon.cjs 4193
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:840,height:720}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,280))}})
 await p.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
     if(this.src.includes('dragon'))window.voice=this
     return play.call(this)
   }
 })
 await p.goto('http://127.0.0.1:'+(process.argv[2]||4221)+'/room.html?qa')
 await p.waitForFunction(()=>window.bookQA)
 const sleep=t=>p.waitForTimeout(t)
 const snap=name=>p.screenshot({path:'qa/new-nai-'+name+'.png'})
 const look=async(x,z)=>{
  await p.evaluate(([x,z])=>{const {camera}=bookQA;camera.position.set(x,.24,z);camera.lookAt(1.47,.199,4.78);document.body.classList.add('clean')},[x,z]);await sleep(480)
 }
 const pose=()=>p.evaluate(()=>{const {camera,life}=bookQA,d=life.pals.dragon;return [...d.matrixWorld.elements,...camera.matrixWorld.elements]})
 await look(1.2,4.47);await snap('idle')
 const start=await pose()
 await p.mouse.click(420,360)
 await p.waitForFunction(()=>window.voice?.currentTime>.4)
 const len=await p.evaluate(()=>voice.duration)
 console.log('duration',len)
 await snap('laugh')
 if(len>10){
  await sleep(1100);await p.mouse.click(420,360)
  assert(await p.evaluate(()=>voice.currentTime>1))
  await p.waitForFunction(()=>voice.currentTime>6.5);await snap('bow')
 }
 await p.waitForFunction(()=>voice.ended)
 await sleep(530);await snap('after')
 assert.deepEqual(start,await pose())
 await look(1.435,4.325);await snap('side')
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await b.close()}
})()
