import * as T from './vendor/three.module.min.js'
import {room} from './link.js'

export function playground(scene,cam,renderer,hero,w){
 const $=id=>document.getElementById(id)
 const recordKey='spud-personal-best-v1'
 const best={broken:0,chain:0,drop:0,domino:0}
 try{
  const saved=JSON.parse(localStorage.getItem(recordKey))
  for(const k of Object.keys(best))if(Number.isSafeInteger(saved?.[k]))best[k]=saved[k]
 }catch{}
 const visited=new Set()
 let last=-10,spin=0,drop=null,tipUntil=0,domino=0,egg=false,eye=false,dirty=false
 const beams=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,depthTest:false,opacity:.66
 }),1800)
 beams.frustumCulled=false;beams.renderOrder=80;beams.visible=false;scene.add(beams)
 const dummy=new T.Object3D()
 function note(text){$('feat').textContent=text;tipUntil=performance.now()+2150}
 function record(key,n){
  if(n>best[key]){best[key]=n;dirty=true}
 }
 function flush(){
  if(dirty)try{localStorage.setItem(recordKey,JSON.stringify(best));dirty=false}catch{}
  $('scores').textContent='个人最佳　破坏 '+best.broken+' 区　贯穿 '+best.chain+' 栋　俯冲 '+best.drop+' m　连锁 '+best.domino
 }
 flush();addEventListener('pagehide',flush)
 function scan(pos){
  beams.visible=eye
  if(!eye)return
  const targets=w.buildings.filter(b=>b.plan&&b.bounds.distanceToPoint(pos)<125)
  targets.sort((a,b)=>a.bounds.distanceToPoint(pos)-b.bounds.distanceToPoint(pos))
  let n=0
  for(const b of targets.slice(0,3))for(const c of b.cells){
   if(n===1800||!c.block||c.state>=3||!['column','beam','slab','hall'].includes(c.block.role))continue
   const post=c.block.role==='column'
   dummy.position.copy(c.center);dummy.scale.fromArray(c.block.dim)
   if(!post){dummy.scale.z*=.23;dummy.scale.x*=.76}
   else dummy.scale.multiply(new T.Vector3(1.75,1,1.75))
   dummy.updateMatrix();beams.setMatrixAt(n,dummy.matrix)
   beams.setColorAt(n++,new T.Color(c.failing||c.damage?0xff442b:post?0xffd344:0x45e4fa))
  }
  beams.count=n;beams.instanceMatrix.needsUpdate=true
  if(beams.instanceColor)beams.instanceColor.needsUpdate=true
 }
 let photo=null,oldHero=true,shot=0
 const held=new Set(),euler=new T.Euler(0,0,0,'YXZ')
 function toggle(){
  if(photo){
   photo=null;held.clear();hero.root.visible=oldHero;document.body.classList.remove('shooting');$('studio').hidden=true;return
  }
  photo=cam.clone(false);euler.setFromQuaternion(photo.quaternion,'YXZ')
  oldHero=hero.root.visible;beams.visible=false
  document.body.classList.add('shooting');$('studio').hidden=false
  $('notice').textContent=''
 }
 function capture(album){
  renderer.render(scene,photo)
  const canvas=renderer.domElement
  if(album&&room){
   try{room.save(canvas);$('notice').textContent='已存入书房相册'}catch(e){$('notice').textContent=e.message}
   return
  }
  const a=document.createElement('a')
  a.download='云朵学园-'+Date.now()+'.png';a.href=canvas.toDataURL();a.click()
  $('notice').textContent='照片已导出'
 }
 function photoKey(k){
  if(k==='KeyH')$('studio').hidden=!$('studio').hidden
  if(k==='KeyJ')hero.root.visible=!hero.root.visible
  if(k==='Enter')capture(false)
  if(k==='KeyB'&&room)capture(true)
  held.add(k)
 }
 function frame(dt){
  const d=k=>Number(held.has(k))
  const move=new T.Vector3(d('KeyD')-d('KeyA'),0,d('KeyS')-d('KeyW')).applyQuaternion(photo.quaternion)
  move.y+=d('KeyQ')-d('KeyE')
  photo.position.addScaledVector(move.normalize(),dt*(d('ShiftLeft')?65:16))
  photo.position.y=T.MathUtils.clamp(photo.position.y,.65,330)
  photo.aspect=cam.aspect;photo.updateProjectionMatrix();renderer.render(scene,photo)
 }
 function key(k,fly,pos){
  if(k==='KeyX'){eye=!eye;$('legend').hidden=!eye}
  if(k==='KeyG'&&fly&&!spin)spin=.72
  if(k==='KeyC'&&drop===null)drop=pos.y
  if(k==='Space')drop=null
 }
 function ram(b,t){
  if(!b?.plan)return
  if(t-last>2.6)visited.clear()
  last=t
  if(visited.has(b))return
  visited.add(b);record('chain',visited.size)
  if(visited.size>=2)note('连续贯穿　× '+visited.size)
 }
 function land(pos){
  const h=Math.max(0,Math.round((drop??pos.y)-pos.y));drop=null
  record('drop',h)
  if(h>=80)note('高空俯冲　'+h+' m')
 }
 function update(dt,pos,t){
  scan(pos)
  if(spin>0){
   spin=Math.max(0,spin-dt)
   hero.pivot.rotation.x=2*Math.PI*(.5+.5*Math.cos(Math.PI*spin/.72))
   if(!spin){hero.pivot.rotation.x=0;if(!egg&&pos.y>100){egg=true;note('彩蛋　会翻面的烤土豆！')}}
  }
  const a=w.stats
  record('broken',a.broken)
  if(a.domino>domino){domino=a.domino;record('domino',domino);note('楼间连锁　× '+domino)}
  $('feat').hidden=performance.now()>tipUntil
  if(t-shot>2){flush();shot=t}
 }
 function reset(){
  flush();visited.clear();eye=beams.visible=egg=false;last=-10;tipUntil=spin=domino=shot=0;drop=null
  hero.pivot.rotation.x=0;$('legend').hidden=$('feat').hidden=true
 }
 return {key,update,reset,flush,land,ram,toggle,frame,photoKey,get photo(){return !!photo},
  release:k=>held.delete(k),pan(x,y){euler.y-=x*.002;euler.x=T.MathUtils.clamp(euler.x-y*.002,-1.55,1.55);photo.quaternion.setFromEuler(euler)},
  zoom(n){photo.fov=T.MathUtils.clamp(photo.fov+n*.032,22,100)},get stats(){return {eye,photo:!!photo,scan:beams.count,chain:visited.size,spin,best}}}
}
