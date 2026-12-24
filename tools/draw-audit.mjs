import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const server=await preview({configFile:false,build:{outDir:process.argv[2]||'dist'},preview:{host:'127.0.0.1',port:4257,strictPort:true}})
const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server']})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 await p.addInitScript(()=>{
  localStorage.setItem('spud-quality','2')
  const gl=WebGL2RenderingContext.prototype
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
   const draw=gl[name]
   gl[name]=function(...args){
    if(window.measure&&args[0]===this.TRIANGLES){
     const bucket=window.measure[this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)?'offscreen':'screen']
     bucket.calls++
     bucket.triangles+=args[name.startsWith('drawArrays')?2:1]*(name.endsWith('Instanced')?args.at(-1):1)/3
    }
    return draw.apply(this,args)
   }
  }
 })
 await p.goto('http://127.0.0.1:4257/school/index.html?qa')
 await p.waitForFunction(()=>window.sandboxStats?.().frames>45)
 const result=await p.evaluate(async()=>{
  const {REVISION}=await import('./vendor/three.module.min.js')
  await new Promise(requestAnimationFrame)
  window.measure={offscreen:{calls:0,triangles:0},screen:{calls:0,triangles:0}}
  await new Promise(requestAnimationFrame)
  const frame=window.measure;window.measure=null
  const {quality,draws,tris}=sandboxStats()
  return {REVISION,quality,draws,tris,...frame}
 })
 assert.equal(result.quality,1);assert(result.screen.calls>0)
 console.log(result)
 writeFileSync('qa/draw-'+result.REVISION+'.json',JSON.stringify(result,null,2))
}finally{await b.close();await server.close()}
