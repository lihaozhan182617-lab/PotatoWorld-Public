const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1440,height:900}});
fs.mkdirSync('qa',{recursive:true});
const errors=[],urls=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,270))});
p.on('response',r=>{if(r.status()>=400)errors.push(r.url());urls.push(r.url())});
const root='http://127.0.0.1:'+(process.argv[2]||4208)+'/';
if(process.env.QA_FILES)await p.route(root+'**',route=>{
 const path=decodeURIComponent(new URL(route.request().url()).pathname);
 return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
});
await p.goto(root,{waitUntil:'networkidle'});
const snap=async n=>p.screenshot({path:'qa/'+n+'.png'});
await snap('home');
await p.click('nav a[href="#work"]');
await p.locator('#cards summary').nth(1).click();
await p.locator('#cards a[href*="lower"]').waitFor();
await snap('work');
await p.click('#about a[href="#top"]');
assert(!urls.some(u=>/\.(bin|glb)$/.test(u)));
console.log('home',await p.evaluate(()=>performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)));
await p.locator('.enter').click();
await p.waitForFunction(()=>document.querySelector('canvas')?.dataset.state||document.querySelector('#status')?.textContent.includes('失败'),null,{timeout:16000});
console.log(await p.locator('#status').textContent());
await p.waitForTimeout(1300);await snap('start');
await p.goto(root+'room.html?qa');
await p.waitForFunction(()=>window.bookQA?.entries.length>0,null,{timeout:15000});
const info=()=>p.evaluate(()=>{const q=window.bookQA,r=q.renderer.info;return [q.mode(),r.render.calls,r.render.triangles,r.render.frame,r.memory.geometries,r.memory.textures,q.entries.length]});
console.log(await info());
await p.waitForFunction(()=>document.querySelector("canvas").dataset.decor==="ready");await p.waitForTimeout(1500);
console.log(await info());
await p.click('#discover');
await p.waitForSelector('#clues');
await snap('guide');
await p.keyboard.press('Escape');
assert(await p.isHidden('#drawer'));
assert.equal(await p.locator('#vr-enter,iframe').count(),0);
for(const view of ['lower','mirror','room']){
 await p.click('#menuKey');await p.click('[data-view="'+view+'"]');await p.waitForTimeout(1350);await snap(view);console.log(view,await info())
}
await p.click('#menuKey');await p.click('#mac-enter');await p.waitForTimeout(1800);await snap('mac');console.log(await info());
await p.keyboard.press('Escape');await p.waitForTimeout(1300);console.log(await info());
assert.equal((await info())[0],'Focus');
assert(!urls.some(u=>u.includes('gallery')));
assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
