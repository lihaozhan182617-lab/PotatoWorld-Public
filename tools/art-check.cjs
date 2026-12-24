const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const dir='qa/'+(process.env.ART_PASS||'after')
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({channel:'chrome',args:['--no-proxy-server','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,500))}})
 await p.goto('http://127.0.0.1:'+process.argv[2]+'/room.html?qa')
 await p.waitForFunction(()=>window.bookQA&&document.querySelector('canvas').dataset.decor==='ready')
 const report=await p.evaluate(()=>{
  const {model,renderer}=bookQA,data=[]
  model.traverse(o=>{
   if(!o.isMesh)return
   o.geometry.computeBoundingBox()
   const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
   data.push([o.name,o.material.name,...[...box.min,...box.max].map(x=>+x.toFixed(3))])
  })
  return {data,calls:renderer.info.render.calls,faces:renderer.info.render.triangles,textures:renderer.info.memory.textures}
 })
 fs.writeFileSync(dir+'/bounds.json',JSON.stringify(report))
 console.log(report.calls,report.faces,report.textures)
 const snap=async name=>{
  await p.waitForTimeout(250)
  await p.screenshot({path:dir+'/'+name+'.png'})
 }
 await p.keyboard.press('h')
 await snap('room')
 for(const v of ['rock','cake','drink','lower','upper','mirror','saw','tags','room']){
   await p.evaluate(v=>document.querySelector('[data-view="'+v+'"][type],button[data-view="'+v+'"]').click(),v)
   await p.waitForFunction(v=>document.querySelector('canvas').dataset.view===v,v)
   if(v!=='room')await snap(v)
   if(['lower','upper','rock'].includes(v)){
    await p.keyboard.press('h')
    const failed=await p.evaluate(view=>{
      const {entries,camera}=bookQA,canvas=document.querySelector('canvas'),label=document.querySelector('#label')
      return entries.filter(e=>e.slot.side===view).filter(e=>{
        const pos=e.base.clone().set(0,0,e.depth/2-.001).applyQuaternion(e.rotation).add(e.base).project(camera)
        canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:(pos.x+1)*innerWidth/2,clientY:(1-pos.y)*innerHeight/2,pointerType:'mouse'}))
        const ok=!label.hidden&&label.textContent===e.book.title&&Math.abs(pos.x)<1&&Math.abs(pos.y)<1
        canvas.dispatchEvent(new PointerEvent('pointerleave'))
        return !ok
      }).map(e=>e.slot.id)
    },v)
    console.log(v,'misses',failed)
    assert.deepEqual(failed,[]);await p.keyboard.press('h')
   }
 }
 for(const [name,x,y,z,a,c,d] of [['original',-.2483,1.7068,3.9211,.0684,1.2679,3.0802],['door',.1,1.55,1.13,0,1.21,4.96],['desk',.14,1.42,1.45,.86,.82,.42],['bed',.53,1.36,2.75,-.88,.52,1.14],['floor',.33,.69,3.56,.41,0,2.83]]){
  await p.evaluate(([x,y,z,a,c,d])=>{const {camera}=bookQA;camera.position.set(x,y,z);camera.lookAt(a,c,d);window.dispatchEvent(new Event('resize'))},[x,y,z,a,c,d])
  await p.waitForTimeout(140)
  const png=await p.evaluate(()=>{
   const {camera,renderer,model}=bookQA
   const c=camera.clone()
   c.fov=2*Math.atan(Math.tan(91*Math.PI/360)/c.aspect)*180/Math.PI
   c.updateProjectionMatrix()
   renderer.render(model.parent,c)
   return renderer.domElement.toDataURL().split(',')[1]
  })
  fs.writeFileSync(dir+'/'+name+'.png',Buffer.from(png,'base64'))
 }
 await p.setViewportSize({width:1180,height:725})
 await snap('resize')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
