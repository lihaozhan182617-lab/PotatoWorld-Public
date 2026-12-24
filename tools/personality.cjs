// node tools/test-release.mjs personality
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
async function main(){
 const {Group,Vector3,Mesh,BoxGeometry}=await import('three');
 const {personality}=await import('../src/personality.js');
 const model=new Group(),rat=new Mesh(new BoxGeometry(.1,.1,.1)),life={times:{}};
 rat.name='痞子鼠鼠';rat.position.set(.4,.3,.5);model.add(rat);
 const update=personality(model,life),dir=new Vector3(1,0,0),p=new Vector3();
 let now=0;
 const frame=(speed=0,floor=false,mirror=false)=>update(now+=50,.05,p,dir,speed,floor,mirror,false);
 assert(frame().look>0);
 for(let i=0;i<369;i++)frame();
 assert(life.personality.yawn>.95);
 for(let i=0;i<14;i++)frame(1);
 assert(life.personality.rush>.9);
 frame();assert(frame().brake>0);
 frame(0,true);assert(frame(0,true).land>0);
 frame(0,false,true);assert(frame(0,false,true).hello>0);
 for(const key of ['dress','bite','sip']){
   life.times[key]=now;
   for(let i=0;i<12;i++)frame();
   assert(life.personality[key]>.9,key);
 }
 life.chasing=true;rat.position.set(-3,0,1);
 const pivot=new Group();pivot.position.copy(rat.position);pivot.add(rat);
 for(let i=0;i<36;i++)frame();
 assert(life.personality.turn<-1);
 console.log('PASS idle, gaze, flight, brake, landing, greeting, outfit, cake, drink, chase');
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 try{
   const page=await b.newPage({viewport:{width:1280,height:800}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const snap=name=>page.screenshot({path:'qa/'+name+'.png'});
   await page.route('**/models/room33.bin',async route=>{await page.waitForTimeout(950);await route.continue()});
   await page.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa&view=mirror',{waitUntil:'domcontentloaded'});
   await snap('arrival');
   await page.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle');
   await page.waitForSelector('#arrival',{state:'hidden'});
   const camera=()=>page.evaluate(()=>bookQA.camera.matrixWorld.toArray());
   const before=await camera();
   for(const key of ['dress','bite','sip']){
     await page.evaluate(k=>bookQA.life.effect(k),key);
     await page.waitForFunction(k=>bookQA.life.personality[k]>.4,key,{timeout:5000});
   }
   assert.deepEqual(await camera(),before);
   await page.click('#menuKey');await page.waitForTimeout(450);
   await snap('menu');
   await page.setViewportSize({width:900,height:600});
   await page.locator('#drawer summary').last().click();
   await page.keyboard.press('Escape');
   await page.click('#explore');await page.waitForTimeout(1400);
   await page.keyboard.press('v');await page.waitForTimeout(900);
   assert(await page.evaluate(()=>bookQA.walk.third));
   await snap('flight-ui');
   assert.deepEqual(errors,[]);
   console.log('PASS camera, resize, third person, no console errors');
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

