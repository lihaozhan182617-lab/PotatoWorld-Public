// Force fallback paths in an isolated Chrome profile.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1100,height:720}});
   const failed=[];
   p.on('pageerror',e=>failed.push(e.message));
   for(const name of ['dragon.ktx2','detail.lod'])await p.route('**/models/'+name,r=>r.fulfill({status:503,body:'offline'}));
   await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa');
   await p.waitForFunction(()=>window.bookQA?.renderer.domElement.dataset.decor==='ready');
   assert(await p.evaluate(()=>bookQA.life.pals.dragon.material.map.image.width===2048));
   await p.click('#menuKey');await p.selectOption('#quality','medium');
   await p.reload();await p.waitForFunction(()=>window.bookQA);
   assert.equal(await p.inputValue('#quality'),'medium');
   assert.deepEqual(failed,[]);
   console.log('PASS JPEG, full-detail fallback, quality after reload');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
