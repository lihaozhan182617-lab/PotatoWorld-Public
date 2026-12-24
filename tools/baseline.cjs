const {chromium}=require('playwright-core')
const fs=require('node:fs'),assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 const issues=[],warnings=[],data={issues,warnings}
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text());if(m.type()==='warning'&&!warnings.includes(m.text()))warnings.push(m.text())})
 p.on('pageerror',e=>issues.push(e.message))
 const base='http://127.0.0.1:'+process.argv[2]+'/'
 const cat=process.env.R1_BASELINE==='old'?'r180':'r188'
 const dir='qa/'+cat
 fs.mkdirSync(dir,{recursive:true})
 for(const [name,url] of [['room','room.html?qa'],['school','school/index.html?qa']]){
  await p.goto(base+url)
  if(name==='room')await p.waitForFunction(()=>window.bookQA&&bookQA.renderer.domElement.dataset.decor==='ready')
  else await p.waitForFunction(()=>window.sandboxStats?.().frames>6)
  await p.waitForTimeout(1300)
  const stats=await p.evaluate(async name=>{
   const c=name==='room'?bookQA.renderer.domElement:document.querySelector('canvas')
   const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   const meta={width:c.width,height:c.height,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}
   if(name==='room'){
    const r=bookQA.renderer
    return {...meta,version:bookQA.revision,webgl:r.isWebGLRenderer,calls:r.info.render.calls,triangles:r.info.render.triangles,...r.info.memory}
   }
   const {draws,tris,geometries,textures}=sandboxStats()
   return {...meta,version:(await import('./vendor/three.module.min.js')).REVISION,webgl:!!gl,calls:draws,triangles:tris,geometries,textures}
  },name)
  data[name]=stats;console.log(name,stats)
  await p.screenshot({path:dir+'/'+name+'.png'})
  assert.equal(stats.version,cat.slice(1));assert(stats.webgl)
 }
 fs.writeFileSync(dir+'/baseline.json',JSON.stringify(data,null,2))
 console.log(warnings.map(t=>t.slice(0,160)));assert.deepEqual(issues,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
