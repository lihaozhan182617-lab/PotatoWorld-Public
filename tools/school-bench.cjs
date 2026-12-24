const {chromium}=require('playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict')
const out='qa/school-bench'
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
 const sample=async(name,ms)=>{report[name]=await page.evaluate(duration=>new Promise(resolve=>{
 let times=[],start=performance.now(),last=start
 function tick(){const now=performance.now();times.push(now-last);last=now
 if(now-start<duration)return requestAnimationFrame(tick)
 times.sort((a,b)=>a-b)
 resolve({...sandboxStats(),samples:times.length,p95ms:+times[Math.ceil(times.length*.95)-1].toFixed(2),maxms:+times.at(-1).toFixed(2)})}
 requestAnimationFrame(tick)
 }),ms);console.log(name,report[name].broken,report[name].p95ms)}
 const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
 await sample('spawn',2000);await shot('spawn')
 await page.mouse.click(430,160);await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>testRoom.pos.set(86,6.33,571));await key('v');await page.mouse.down({button:'right'});await wait(1000);await page.mouse.up({button:'right'})
 await sample('punch',1200);await shot('punch')
 await key('r');await wait(300);await page.evaluate(()=>testRoom.pos.set(86,6.33,571));await key('2');await page.mouse.down();await sample('rockets',3600);await page.mouse.up()
 await key('r');await wait(400);await sample('reset',700)
 const stats=()=>page.evaluate(()=>sandboxStats())
 const until=fn=>page.waitForFunction(fn,null,{timeout:4500})
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k)
 const place=(x,y,z)=>page.evaluate(v=>testRoom.pos.set(...v),[x,y,z])
 await key('Escape');await until(()=>sandboxStats().audio==='suspended')
 await page.click('#resume');await until(()=>sandboxStats().audio==='running')
 await key('r');await key('Space');await down('Shift');await down('w')
 await wait(1850);report.run=await stats();await up('w');await up('Shift');await shot('run')
 console.log('run',report.run.pos,report.run.impacts,report.run.broken)
 await key('r');await key('Space');await page.evaluate(()=>testRoom.aim(0,-.2))
 await down('Shift');await down('w');await wait(480);report.low=await stats();await up('w');await up('Shift')
 await key('r');await key('Space');await place(86,86,551);await key('c')
 await wait(1550);report.dive=await stats();await shot('dive')
 console.log('dive',report.dive.pos,report.dive.impacts,report.dive.landings,report.dive.broken)
 await key('r');await key('Space');await place(86,76,573);await key('c')
 await wait(1300);report.ground=await stats()
 console.log('ground',report.ground.landings,report.ground.broken)
 await key('r');await place(86,6.33,571);await key('f');await wait(550);report.kick=await stats()
 for(const size of [12,25,5]){
  await key('r');for(let i=0;i<[12,25,5].indexOf(size);i++)await key('t')
  await key('Space');await place(86,70,635);await down('Shift');await down('d');await wait(640)
  report['size'+size]=await stats();await up('d');await up('Shift')
 }
 await key('r');await wait(250);report.final=await stats()
 console.log('sizes',[12,25,5].map(h=>report['size'+h].speed),'kick',report.kick.broken)

 await page.setViewportSize({width:960,height:540});await wait(500);await shot('resize')
 report.resize=await page.evaluate(()=>[document.querySelector('canvas').clientWidth,document.querySelector('canvas').clientHeight])
 fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
 assert(report.run.pos[2]<485 && report.run.impacts>=2 && report.run.bodies<=125)
 assert(report.low.speed>80 && report.low.broken===0)
 assert(report.dive.impacts>0 && report.dive.landings===1 && report.dive.broken>0)
 assert(report.ground.landings===1 && report.ground.broken>0)
 assert(report.kick.broken>0)
 assert(report.size5.speed>report.size12.speed && report.size12.speed>report.size25.speed)
 for(const k of ['broken','bodies','rest','pending','impacts','landings','shots'])assert.equal(report.final[k],0)
 assert(report.punch.broken>0&&report.rockets.broken>0)
 for(const k of ['broken','bodies','rest','pending'])assert.equal(report.reset[k],0)
 assert.deepEqual(report.resize,[960,540]);assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
