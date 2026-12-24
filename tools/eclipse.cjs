const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.setDefaultTimeout(9000);
 const plate=async()=>{
   const xy=await p.evaluate(()=>{
     const c=bookQA.camera,v=c.position.clone().set(1.287,.78,.597).project(c);
     return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
   });
   await p.mouse.click(...xy);await p.waitForTimeout(500);
 };
 const ready=()=>p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.state==='idle');
 const snap=async name=>{await p.waitForTimeout(1850);await p.screenshot({path:'qa/eclipse-'+name+'.png'})};
 const step=id=>p.waitForSelector('#eclipse[open][data-step="'+id+'"]');
 const flag=()=>p.evaluate(()=>localStorage.getItem('room33-eclipse-v1'));
 const pose=()=>p.evaluate(()=>bookQA.camera.matrixWorld.toArray());
 const press=text=>p.getByRole('button',{name:text,exact:true}).click();
 await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa&view=cake');
 await ready();
 const start=await pose();
 for(let i=0;i<2;i++){await plate();assert(!await p.isVisible('#eclipse'))}
 await plate();await step('choice');await snap('choice');
 await press('和家人回去');await step('home');await press('回到书房');
 assert.equal(await flag(),null);assert.deepEqual(await pose(),start);
 await plate();await step('choice');await press('献祭家族，换取力量');
 await step('confirm');await p.keyboard.press('Escape');
 assert.equal(await flag(),null);assert(!await p.isVisible('#eclipse'));
 await plate();await step('choice');await press('献祭家族，换取力量');
 await step('confirm');assert.equal(await flag(),null);
 await press('确认献祭');await step('divine');await snap('divine');
 assert.equal(await flag(),'divine');await press('回到书房');
 assert.deepEqual(await pose(),start);
 await p.setViewportSize({width:960,height:600});await p.reload();await ready();
 for(let i=0;i<3;i++)await plate();
 await step('divine');await p.keyboard.press('Escape');await p.click('#menuKey');
 await p.click('[data-view=room]');await ready();
 await p.click('#explore');
 await p.waitForFunction(()=>bookQA.walk.walking());
 await p.waitForTimeout(950);
 // Position the test player above the desk, then aim via the real mouse handler.
 await p.evaluate(()=>{
   const {camera,walk}=bookQA;
   walk.body.x=1.287;walk.body.z=1.06;
   const a=camera.rotation.clone().setFromQuaternion(camera.quaternion,'YXZ');
   document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(a.y/.0021),movementY:Math.round((a.x+.945)/.0021)}));
 });
 await p.waitForTimeout(1050);
 console.log('aim',await p.innerText('#hint'));
 const prior=await pose();
 await p.keyboard.press('f');await step('divine');
 await p.waitForFunction(()=>!document.pointerLockElement);
 await p.waitForTimeout(1350);await press('回到书房');
 await p.waitForFunction(()=>bookQA.walk.walking());
 assert.deepEqual(await pose(),prior);
 console.log('PASS F, release pointer, restore exploration');
 assert.deepEqual(errors,[]);
 console.log('PASS 3 bites, refusal, plate replay, Esc, confirmation, camera, reload, return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
