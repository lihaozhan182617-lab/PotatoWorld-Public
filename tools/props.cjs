const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,350));errors.push(m.text())}})
 await p.addInitScript(()=>{
   window.sounds=[]
   window.peak=0
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...args){
     if(dest===this.context.destination){
       if(!window.meter){
         window.meter=this.context.createAnalyser()
         const data=new Float32Array(meter.fftSize)
         setInterval(()=>{meter.getFloatTimeDomainData(data);peak=Math.max(peak,...data)},15)
       }
       connect.call(this,meter)
     }
     return connect.call(this,dest,...args)
   }
   window.pitches=[]
   const ramp=AudioParam.prototype.exponentialRampToValueAtTime
   AudioParam.prototype.exponentialRampToValueAtTime=function(...args){if(args[0]>=82&&args[0]<=330)pitches.push(args[0]);return ramp.apply(this,args)}
   const start=OscillatorNode.prototype.start
   OscillatorNode.prototype.start=function(...args){sounds.push([this.context.state,this.frequency.value.toFixed(1),this.type]);return start.apply(this,args)}
 })
 await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa')
 await p.waitForFunction(()=>window.bookQA)
 const snap=async n=>{await p.waitForTimeout(420);await p.screenshot({path:'qa/props-'+n+'.png'})}
 const view=async v=>{await p.click('#menuKey');await p.click('[data-view="'+v+'"]');await p.waitForFunction(v=>{const d=bookQA.renderer.domElement.dataset;return d.view===v&&d.state==='idle'},v)}
 const click=async(...pt)=>{
 const xy=await p.evaluate(pt=>{const c=bookQA.camera,v=c.position.clone().fromArray(pt).project(c);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]},pt)
 await p.mouse.move(...xy)
 const name=await p.evaluate(()=>document.querySelector('#label:not([hidden])')?.textContent)
 console.log(name,xy.map(Math.round))
 await p.mouse.click(...xy)
 return name
 }
 const pos=await p.evaluate(()=>bookQA.model.children.find(o=>o.name.includes('书桌椅')).position.toArray())
 console.log(pos)
 console.log('saw',await p.evaluate(()=>bookQA.model.children.filter(m=>/电锯|锯片|锯齿|琴弦/.test(m.name)).map(m=>[m.name,m.children.length,m.geometry?.groups.length])))
 for(let i=1;i<=5;i++){
   await click(...pos)
   await p.waitForTimeout(250)
   const progress=await p.evaluate(()=>bookQA.model.children.find(o=>o.name.includes('书桌椅')).geometry.drawRange)
   console.log(i,progress)
   await p.screenshot({path:'qa/new-pop'+i+'.png',clip:{x:595,y:284,width:320,height:320}})
   assert.equal(await p.evaluate(()=>bookQA.model.children.find(o=>o.name.includes('书桌椅')).visible),i<5)
 }
 await snap('room')
 console.log('visible',await p.evaluate(()=>bookQA.model.children.find(o=>o.name.includes('书桌椅')).visible))
 await view('cake');await snap('fresh')
 for(let i=1;i<=3;i++){await p.evaluate(()=>window.peak=0);await click(1.287,.78,.597);await snap('bite'+i)
   const peak=await p.evaluate(()=>window.peak)
   console.log('bite peak',peak);assert.ok(peak>.05)}
 await p.waitForSelector('#eclipse[open]');
 await p.keyboard.press('Escape');
 await p.waitForSelector('#eclipse',{state:'hidden'});
 await view('saw');await snap('neck')
 await click(1.62,1.1,4.04)
 for(let i=0;i<6;i++)await click(1.633,1.6,4.06378+(i-2.5)*.00989)
 console.log(await p.evaluate(()=>[sounds.length,sounds.every(s=>s[0]==="running"),pitches]))
 await p.evaluate(()=>pitches.length=0)
 const [bass,treble]=await p.evaluate(()=>[0,5].map(i=>{
   const c=bookQA.camera,v=c.position.clone().set(1.633,1.6,4.06378+(i-2.5)*.00989).project(c)
   return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 }))
 await p.mouse.move(...bass);await p.mouse.down()
 await p.mouse.move(...treble);await p.mouse.move(...bass);await p.mouse.up()
 await p.waitForTimeout(240)
 const pitches=await p.evaluate(()=>window.pitches)
 console.log('strum',pitches)
 assert.equal(pitches.filter(x=>x===82.41).length,2)
 assert.equal(pitches.filter(x=>x===329.63).length,1)
 await view('room')
 console.log('returned',await p.isVisible('#places'),errors.length)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
