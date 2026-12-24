const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 const cdp=await p.context().newCDPSession(p);
 const start=Date.now();
 p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,200));if(m.type()==='error')errors.push(m.text())});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa');
 await p.waitForFunction(()=>window.bookQA?.renderer.domElement.dataset.decor==='ready');
 await p.waitForTimeout(1200);
 const stats=()=>p.evaluate(()=>{
 const {renderer:r,model,quality}=bookQA;
 const a=r.info;
 return {calls:a.render.calls,tri:a.render.triangles,geo:a.memory.geometries,tex:a.memory.textures,frame:a.render.frame,programs:a.programs.length,lod:quality?.stats(),compressed:model.children.find(o=>o.name==='奶龙')?.material.map?.isCompressedTexture};
 });
 console.log('auto',await stats());assert((await stats()).lod[1]>=12);
 for(const q of ['high','medium','low']){
 await p.click('#menuKey');await p.selectOption('#quality',q);await p.click('#menuKey');
 await p.waitForTimeout(700);
 console.log(q,await stats());
 await p.screenshot({path:'qa/quality-'+q+'.png'});
 }
 const view=async id=>{await p.click('#menuKey');await p.click('[data-view="'+id+'"]');await p.waitForFunction(id=>bookQA.renderer.domElement.dataset.view===id&&bookQA.renderer.domElement.dataset.state==='idle',id)};
 const rounds=Number(process.env.LOOPS||2);
 let baseline;
 for(let i=0;i<rounds;i++){
   for(const id of ['mirror','lower','room'])await view(id);
   await p.waitForTimeout(400);
   const m=await stats();
   await cdp.send('HeapProfiler.collectGarbage');
   const heap=await cdp.send('Runtime.getHeapUsage');
   console.log('time',Math.round((Date.now()-start)/1000),'heapMB',Math.round(heap.usedSize/1048576*100)/100,'DOM',await cdp.send('Memory.getDOMCounters'));
   console.log('cycle',i,m);
   if(!i)baseline=m;
   else for(const k of ['geo','tex','programs'])assert.equal(m[k],baseline[k]);
 }
 await p.waitForTimeout(15900);
 const frame=(await stats()).frame;
 await p.waitForTimeout(1400);
 assert.equal((await stats()).frame,frame);
 console.log('idle frames stable',frame);
 await p.mouse.move(20,20);
 await p.waitForTimeout(550);
 assert((await stats()).frame>frame);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
