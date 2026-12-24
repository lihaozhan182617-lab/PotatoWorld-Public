const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:800}});
   p.setDefaultTimeout(12000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k);
   const snap=n=>p.screenshot({path:'qa/route-'+n+'.png'});
   const ready=()=>p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle');
   const locked=()=>p.waitForFunction(()=>bookQA.walk.walking());
   const gap=()=>p.evaluate(()=>bookQA.camera.position.distanceTo(bookQA.walk.body));
   await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa');
   await ready();
   await p.click('#explore');await locked();await wait(750);
   assert(await p.isVisible('#firstFlight'));await snap('help');
   await p.evaluate(()=>{
     const a=bookQA.camera.rotation.clone().setFromQuaternion(bookQA.camera.quaternion,'YXZ');
     document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(a.y/.0021),movementY:Math.round(a.x/.0021)}));
   });
   await wait(390);
   await press('v');
   await p.waitForFunction(()=>bookQA.camera.position.distanceTo(bookQA.walk.body)>.72);
   console.log('initial gap',await gap(),await p.evaluate(()=>[bookQA.walk.body.toArray(),bookQA.camera.position.toArray(),bookQA.walk.third,bookQA.walk.walking()]));await snap('initial');
   assert(await gap()>.65);
   await p.keyboard.down('s');await p.waitForFunction(()=>bookQA.walk.body.z>4.791);await p.keyboard.up('s');await wait(320);
   const rear=await p.evaluate(()=>({z:bookQA.walk.body.z,camera:bookQA.camera.position.z,third:bookQA.walk.third}));
   console.log('wall',rear);
   assert(Math.abs(rear.z-4.792)<.003&&!rear.third&&rear.camera<4.903);
   await snap('wall');
   await p.keyboard.down('w');await p.waitForFunction(()=>bookQA.walk.body.z<3.55);await p.keyboard.up('w');await wait(500);
   assert(await gap()>.65);
   await press('q');await press('f');await wait(500);
   await snap('third');
   await press('r');await p.waitForFunction(()=>bookQA.walk.landed);await wait(480);
   const before=await p.evaluate(()=>bookQA.camera.matrixWorld.toArray());
   await press('Escape');await wait(400);await p.click('#resume');await locked();await wait(500);
   assert.deepEqual(await p.evaluate(()=>bookQA.camera.matrixWorld.toArray()),before);
   await press('Escape');await p.click('#quit');await ready();
   await p.setViewportSize({width:1060,height:680});
   await p.click('#menuKey');await p.click('#stampCount');
   await p.locator('#stampList').scrollIntoViewIfNeeded();await wait(460);
   assert.equal(await p.locator('#stampList section').count(),4);
   assert.match(await p.innerText('#stampList'),/落脚点/);await snap('journal');
   await p.reload();await ready();await p.click('#explore');await locked();await wait(400);
   assert(!await p.isVisible('#firstFlight'));
   assert.match(await p.innerText('#stampCount'),/1 \/ 16/);
   // Place the QA player at the aisle entrance. Use real flight input from here.
   await p.evaluate(()=>{
     const {walk,camera}=bookQA;
     walk.body.x=1.395;walk.body.z=1.9;
     const a=camera.rotation.clone().setFromQuaternion(camera.quaternion,'YXZ');
     document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(a.y/.0021),movementY:Math.round(a.x/.0021)}));
   });
   await wait(400);
   await p.evaluate(async()=>{
     const fly=async(code,until)=>{
       document.defaultView.dispatchEvent(new KeyboardEvent('keydown',{code}));
       const end=performance.now()+5600;
       while(!until(bookQA.walk.body)&&performance.now()<end)await new Promise(requestAnimationFrame);
       document.defaultView.dispatchEvent(new KeyboardEvent('keyup',{code}));
       if(!until(bookQA.walk.body))throw Error(code+' blocked '+bookQA.walk.body.toArray());
       await new Promise(resolve=>setTimeout(resolve,480));
     };
     await fly('KeyE',v=>v.y<=.545);
     await fly('KeyW',v=>v.z<=.65);
     await fly('KeyA',v=>v.x<=1);
     await fly('KeyQ',v=>v.y>=.556);
   });
   const desk=await p.evaluate(()=>bookQA.walk.body.toArray());
   console.log('under desk',desk);assert(Math.abs(desk[1]-.557)<.003);
   await snap('desk');
   assert.deepEqual(errors,[]);
   console.log('PASS guide, camera retraction, release, R, pause, saved journal, resize');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
