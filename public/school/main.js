import {playground} from './play.js'
import {room} from './link.js'
const divine=!room||room.divine

import {effects} from './effects.js'
import {summerSky,bakeContact} from './art.js'
import {adaptive} from './budget.js'
import * as T from './vendor/three.module.min.js'
import {vec,world,rand} from './break.js'
import {campus,potato} from './assets.js'
import {floorAt} from './ground.js'
import {start,sound,listen,mute,audioState,resetAudio,audioInfo,volume} from './audio.js'
const $=id=>document.getElementById(id),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
const s=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.12,1350),r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.append(r.domElement)
let quality=1
try{$('quality').selectedIndex=clamp(Number(localStorage.getItem('spud-quality'))||0,0,3)}catch{}
const adjust=adaptive(change=>{
 if($('quality').selectedIndex)return
 const target=clamp(quality+change,0,2)
 if(target!==quality){quality=target;resize()}
})
function resize(){if($('quality').selectedIndex)quality=$('quality').selectedIndex-1;r.setPixelRatio(Math.min(devicePixelRatio,[.65,1,1.45][quality],1600/innerWidth));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;$('quality').onchange=()=>{try{localStorage.setItem('spud-quality',$('quality').selectedIndex)}catch{}resize()};resize()
s.background=new T.Color(0x8ddcfe);s.fog=new T.FogExp2(0xc3e5fa,.00232)
let sun=new T.DirectionalLight(0xffedd4,2.55);sun.position.set(73,92,60);s.add(sun,new T.HemisphereLight(0xfff6e9,0xb9cef3,1.67))
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.061;sun.shadow.bias=-.00018
Object.assign(sun.shadow.camera,{left:-83,right:83,top:83,bottom:-83,near:.5,far:350});sun.shadow.camera.updateProjectionMatrix();s.add(sun.target)
const sky=summerSky()
s.add(sky)
let w=world(s,sound)
if(room){
 $('albumKey').textContent='B 存入书房　'
 $('load').textContent='正在进入云朵学园…'
 if(!divine){
  $('hint').textContent='点击接管鼠标　WASD 移动　空格 飞行　P 摄影　Esc 菜单'
  document.querySelector('#menu h1').textContent='校园漫游'
  document.querySelector('#menu small').innerHTML='WASD 移动 · 空格 飞行 / 落地 · Q / E 升降 · V 切视角 · P 摄影<br>在书房解锁神土豆后可使用破坏能力。'
  $('scores').hidden=true
 }
}
const [lod,hero]=await Promise.all([campus(s,w),potato(s)]).catch(error=>{
 $('load').textContent='校园载入失败，点击重试';$('load').onclick=()=>location.reload();throw error
})
const dress=room?.dress(hero)
bakeContact(w)
const visuals=effects(s,hero)
const play=playground(s,cam,r,hero,w)
$('vol').oninput=()=>volume(Number($('vol').value))
const pos=hero.root.position,vel=vec(),front=vec(),dir=vec(),right=vec(),keys=new Set(),up=vec(0,1,0)
let yaw=0,pitch=-.11,fly=false,dive=false,first=false,H=12,zoom=1,weapon=false,charge=0,hold=false,charging=false,paused=false,attack=null,comboSide=1,recoil=0,shake=0,flash=0,freeze=0,air=0,t=0,phase=0,cool=0,queued=false,view=2.15,press=0,bang=0,brake=0,boost=0,ground=0
// Sprint speed, response rate, threshold and impact scale.
const forms={
 5:{speed:160,response:8,threshold:54,force:.88},
 12:{speed:137,response:5.6,threshold:46,force:1},
 25:{speed:112,response:3.9,threshold:36,force:1.18}
}
let bank=0,arm=26,lastImpact=-1,impacts=0,landings=0
let face=Math.PI,orbit=0,shots=[],trail=0,perf=[],measure=0,elapsed=0,frames=0
const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x29304d,transparent:true,opacity:.25,depthWrite:false}));shadow.rotation.x=-Math.PI/2;s.add(shadow)
const fpGun=hero.gun.clone();cam.add(fpGun);s.add(cam);fpGun.position.set(.22,-.18,-.46);fpGun.rotation.y=Math.PI/2;fpGun.scale.setScalar(.47)
const missile=new T.Group()
for(let [z,d,h,c] of [[0,.092,.43,0xffb52a],[-.27,.115,.2,0xff4328],[.21,.12,.12,0x146ca9]]){
 let o=new T.Mesh(z<0?new T.ConeGeometry(d,h,14):new T.CylinderGeometry(d,d,h,14),new T.MeshBasicMaterial({color:c}));o.rotation.x=-Math.PI/2;o.position.z=z;missile.add(o)
}
let light=new T.PointLight(0xffac2e,0,40);s.add(light)
let mark=new T.Group();s.add(mark)
const scorch=new T.LineBasicMaterial({color:0x473939})
for(let i=0;i<9;i++){
 let a=i*.698,pts=[vec()]
 for(let j=1;j<6;j++){a+=rand(-.35,.35);pts.push(vec(j*.26*Math.sin(a),0,j*.26*Math.cos(a)))}
 mark.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),scorch))
 for(const n of [2,4]){
  const branch=[pts[n].clone()]
  for(let j=0;j<3;j++)branch.push(branch.at(-1).clone().add(vec(Math.sin(a+n*.8+j*.23)*.145,0,Math.cos(a+n*.8+j*.23)*.145)))
  mark.add(new T.Line(new T.BufferGeometry().setFromPoints(branch),scorch))
 }
}
function clear(){orbit=0;keys.clear();charging=hold=queued=false;charge=0;attack=null}
function reset(){
 play.reset();visuals.reset();resetAudio();bank=impacts=landings=0;arm=26;lastImpact=-1;w.reset();clear();shots.forEach(a=>s.remove(a.o));shots=[];vel.setScalar(0);face=Math.PI;orbit=0;pos.set(86,6.33,635);H=divine?12:5;pos.y=.33+H/2;pitch=.015;yaw=0;zoom=1
 weapon=fly=dive=first=mark.visible=false;shake=freeze=air=cool=boost=flash=recoil=press=0;ground=.33;view=2.15;bang=brake=phase=trail=0;comboSide=1;front.set(0,0,-1);dir.copy(front);right.set(1,0,0)
}
reset()
function pause(v){if(play.photo)play.toggle();play.flush();paused=v;document.body.classList.toggle('paused',v);$('menu').hidden=!v;clear();if(v){mute();document.exitPointerLock();if(document.activeElement)document.activeElement.blur()}else lock()}
function lock(){start();$('hint').hidden=true;if(!document.pointerLockElement)r.domElement.requestPointerLock()?.catch(()=>{$('hint').hidden=false})}
$('resume').onclick=()=>pause(false);$('reset').onclick=()=>{reset();pause(false)}
$('room').hidden=!room
$('room').onclick=()=>{mute();play.flush();location.replace('../room.html?return=school')}
addEventListener('pagehide',()=>{mute();play.flush()})
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&!paused)pause(true)}
onblur=()=>{if(!paused)pause(true)}
oncontextmenu=e=>e.preventDefault()
onmousemove=e=>{if(play.photo)return play.pan(e.movementX,e.movementY);if(!paused&&(document.pointerLockElement||e.buttons)){if(e.altKey)orbit-=e.movementX*.0025;else yaw-=e.movementX*.0025;pitch=clamp(pitch-e.movementY*.0025,-1.45,1.32)}}
onwheel=e=>{if(play.photo)return play.zoom(e.deltaY);if(!paused)zoom=clamp(zoom+e.deltaY*.001,.57,3)}
onkeydown=e=>{
 let k=e.code;if(k=='Escape'){pause(!paused);return}
 if(paused||e.repeat||e.ctrlKey||e.metaKey)return
 if(k==="KeyP"){clear();play.toggle();if(play.photo)mute();else start();return}
 if(play.photo)return play.photoKey(k)
 if(!divine&&!['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyV','Space','KeyR'].includes(k))return
 play.key(k,fly,pos)
 keys.add(k);start()
 if(k=='KeyR')reset()
 if(k=='KeyV')first=!first
 if(k=='KeyT'){let old=H;H=H===12?25:H===25?5:12;pos.y+=(H-old)/2;pos.y=Math.max(pos.y,H*.5+floorAt(pos))}
 if(k=='Digit1'||k=='Digit2'){weapon=k=='Digit2';hold=charging=queued=false;attack=null;charge=0}
 if(k=='KeyF'&&!attack&&!weapon&&!charging)begin('kick')
 if(k=='Space'){fly=!fly;dive=false;vel.y=fly?13:0;press=.4;sound('fly',pos)}
 if(k==='KeyC'){dive=true;fly=true}
}
onkeyup=e=>{play.release(e.code);keys.delete(e.code);if(e.code.startsWith('Alt'))orbit=0;if(e.code.startsWith('Shift'))brake=.36}
r.domElement.onmousedown=e=>{
 if(paused||play.photo)return
 if(!document.pointerLockElement){lock();return}
 if(!divine)return
 if(e.button===0){hold=true;queued=true}
 if(!weapon&&e.button===2&&!attack)charging=true
}
onmouseup=e=>{if(e.button==0)hold=false;if(e.button==2&&charging){charging=false;begin('heavy');charge=0}}
function begin(k){
 let kick=k=='kick',heavy=k=='heavy'
 attack={k,age:0,len:kick?.62:heavy?.65:.385,level:charge,side:comboSide,done:false};comboSide*=-1;sound(k,pos)
}
function feedback(p,k,big){
 if(big)visuals.shock(p,k==='BOOM!'?up:dir,H,true)
 bang=.41;$('bang').textContent=k;shake=big?.34:.15;freeze=big?.069:.037;flash=big?.16:.07;light.position.copy(p);recoil=big?1:.55
}
function fire(){hero.root.rotation.y=yaw+Math.PI/2;hero.root.updateMatrixWorld(true);
 let p=first?cam.position.clone().addScaledVector(dir,.75):hero.gun.localToWorld(vec(.53,0,0)),v=dir.clone(),h=w.cast(cam.position,v,460)
 if(h&&h.d>cam.position.distanceTo(pos))v=h.p.clone().sub(p).normalize()
 let o=missile.clone();o.position.copy(p);o.scale.setScalar(H*.66);o.quaternion.setFromUnitVectors(vec(0,0,-1),v);s.add(o)
 shots.push({o,v,age:0});cool=.46;recoil=1;shake=.11;flash=.18;light.position.copy(p);sound('shoot',p)
 w.wave(p,v,H*.31);vel.addScaledVector(dir,-4)
}
function step(dt){
 if(freeze>0){freeze-=dt;return}
 t+=dt;recoil=Math.max(0,recoil-dt*4);shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt*1.8);cool-=dt;press=Math.max(0,press-dt);brake=Math.max(0,brake-dt);bang-=dt
 front.set(-Math.sin(yaw),0,-Math.cos(yaw));right.crossVectors(front,up);dir.copy(front).multiplyScalar(Math.cos(pitch));dir.y=Math.sin(pitch)
 let D=k=>+keys.has(k),z=D('KeyW')-D('KeyS'),x=D('KeyD')-D('KeyA'),y=D('KeyQ')-D('KeyE')
 let fast=D('ShiftLeft')||D('ShiftRight'),target=(fly?dir:front).clone().multiplyScalar(z).addScaledVector(right,x)
 if(fly)target.y+=y
 const form=forms[H]
 if(dive)target.set(x*.32,-1,-z*.42).applyAxisAngle(up,yaw)
 const speed=!divine?(fly?15:7):fly?(dive?(pos.y>85?210:158):fast?form.speed:33):(fast?27:12)
 target.normalize().multiplyScalar(speed)
 const rate=fly?form.response*(dive?2:fast?1:brake>0?1.8:1.3):19
 const f=1-Math.exp(-rate*dt)
 vel.x=lerp(vel.x,target.x,f);vel.z=lerp(vel.z,target.z,f)
 vel.y=fly?lerp(vel.y,target.y,f):Math.max(-110,vel.y-dt*54)
 if(pos.y<=floorAt(pos)+H*.5+.001&&!dive)vel.y=Math.max(0,vel.y)
 const travel=vel.length(),rad=.335*H
 const lateral=clamp((target.dot(right)-vel.dot(right))/60+x*.48,-1,1)
 bank=lerp(bank,fly?-lateral*.31:0,1-Math.exp(-7*dt))
 // Sweep the three body samples again after each hit. Never advance through pending walls.
 let remaining=dt
 for(let pass=0;pass<5&&remaining>0;pass++){
  const speedNow=vel.length()
  if(speedNow<.0001)break
  const v=vel.clone().normalize(),dist=speedNow*remaining
  let h=null
  for(const u of [0,-1,1]){
   const test=w.cast(pos.clone().addScaledVector(up,H*.158*u),v,dist,rad)
   if(test&&(!h||test.d<h.d))h=test
  }
  if(!h){pos.addScaledVector(v,dist);break}
  pos.addScaledVector(v,Math.max(0,h.d-.035))
  remaining-=h.d/speedNow
  const normalSpeed=-vel.dot(h.normal)
  const glass='窗玻'.includes(h.mat)
  if(divine&&normalSpeed>form.threshold*(glass?.52:1)){
   h.c.box.clampPoint(h.p,h.p)
   const strength=clamp(normalSpeed/110*form.force,.4,1.55)
   h.ram=true;h.followThrough=t-lastImpact<.095;w.hit(h,v,Math.round(3+strength*3),H*(.4+.32*strength))
   if(h.c.state>=3){
    impacts++;play.ram(h.c.B,t)
    vel.multiplyScalar(h.followThrough ? .998 : glass ? .97 : clamp(.69+.12*strength,.7,.88))
    if(!h.followThrough){
     feedback(h.p,'WHAM!',false);freeze=.012;lastImpact=t
    }
    continue
   }
  }
  vel.addScaledVector(h.normal,normalSpeed)
  if(h.normal.y>.6)dive=false
 }
 pos.x=clamp(pos.x,-455,455);pos.z=clamp(pos.z,-345,765);pos.y=Math.min(300,pos.y)
 ground=floorAt(pos);let floor=H*.5+ground
 if(pos.y<=floor){
  if(divine&&(vel.y<-19||dive)){let p=vec(pos.x,ground+.07,pos.z);mark.position.copy(p);mark.scale.setScalar(H*clamp(-vel.y/110,.44,1.4));mark.visible=true
   const force=clamp(-vel.y/110*form.force,.25,1.7)
   landings++;play.land(pos);feedback(p,'BOOM!',true)
   w.hit({p,mat:'石'},up,Math.ceil(force*6),H*(.55+force*.91))
   sound('heavy',p);for(let i=0;i<20;i++)w.cloud(p.clone().addScaledVector(vec(rand(-1,1),0,rand(-1,1)),H*.52),1.85)
   press=.38;fly=false}
  dive=false;pos.y=floor;vel.y=Math.max(0,vel.y)
 }
 let moving=Math.hypot(vel.x,vel.z),prev=phase;phase+=dt*(fast?13:8)
 if(!fly&&moving>3&&Math.floor(phase/Math.PI)!=Math.floor(prev/Math.PI))sound('step',pos)
 boost=lerp(boost,fly?clamp((travel-29)/82,0,1):0,1-Math.exp(-5*dt))
 air=lerp(air,+fly,1-Math.exp(-7*dt))
 if(moving>.2||fly||weapon||attack||hold||queued||charging)face=Math.max(0,face-dt*22)
 if(charging)charge=Math.min(1,charge+dt*.92)
 if((hold||queued)&&!charging&&!attack&&cool<=0){queued=false;weapon?fire():begin('punch')}
 let L=0,R=0,K=0
 if(attack){
  let a=attack;a.age+=dt;let u=a.age/a.len,k=a.k==='kick',heavy=a.k==='heavy'
  let m=u<.25?-.22*Math.sin(u*6.28):u<.53?-.22+1.22*((u-.25)/.28)**2:Math.max(0,1-(u-.53)/.47)
  if(u>=.53&&!a.done){
   m=1;a.done=true
   let origin=pos.clone().addScaledVector(right,(k?-1:a.side)*(k?.14:.33)*H).addScaledVector(up,k?-.21*H:0)
   let aim=fly?dir:front,hit=w.cast(origin,aim,H*(k?.85:.816),H*(k?.13:.16))
   if(hit){
    hit.c.box.clampPoint(hit.p,hit.p);w.hit(hit,aim,heavy?4+Math.round(a.level*4):k?3:2,H*(heavy?.39+a.level*.37:k?.39:.25))
    feedback(hit.p,heavy?'KRAK!':k?'BAM!':'POW!',heavy);vel.addScaledVector(aim,-3.25)
   }
  }
  if(k)K=m;else if(a.side>0)L=m;else R=m
  if(u>=1)attack=null
 }
 hero.root.scale.setScalar(H);hero.root.rotation.set(bank,yaw+Math.PI/2+face,0,'YXZ');hero.root.visible=!first
 dress?.(t)
 hero.pose(t,Math.sin(phase)*Math.min(1,moving/8)*(1-air),boost,weapon,L,R,K,charge,recoil,boost*.84+air*.09+press*.45-brake*.6)
 shadow.position.set(pos.x,ground+.043,pos.z);shadow.scale.set(.37*H,.23*H,1);shadow.material.opacity=.155*Math.max(0,1-(pos.y-floor)/52)
 for(let i=shots.length-1;i>=0;i--){
  let a=shots[i],p=a.o.position,m=152*dt,hit=w.cast(p,a.v,m,0)
  a.age+=dt
  if(hit||p.y+a.v.y*m<floorAt(p)||a.age>4){
   if(hit){w.hit(hit,a.v,7,Math.max(9,H*.68),true);feedback(hit.p,'BOOM!',true)}
   else if(a.age<=4){p.y=floorAt(p)+.07;w.hit({p,mat:'石'},up,6,Math.max(6,H*.65),true);feedback(p,'BOM!',true)}
   s.remove(a.o);shots.splice(i,1)
  }else {p.addScaledVector(a.v,m);w.cloud(p,.56)}
 }
 if(boost>.35&&t>trail){trail=t+.035;for(let i of [-1,1])w.cloud(pos.clone().addScaledVector(right,H*.31*i).addScaledVector(dir,-.4*H),.48)}
 w.step(dt)
}
function render(dt){
 let aim=pos.clone().addScaledVector(up,H*(first?.19:.23))
 view=lerp(view,(1.95+boost*1.12)*zoom,1-Math.exp(-6*dt))
 if(!first){let offset=H*(weapon?.56:.34),sideHit=w.cast(aim,right,offset,.35);aim.addScaledVector(right,sideHit?Math.max(0,sideHit.d-.25):offset)};let back=dir.clone().negate().applyAxisAngle(up,orbit),range=H*view,c=w.cast(aim,back,range,.36)
 if(c)range=Math.max(.15,c.d-.32)
 arm=Math.min(range,lerp(arm,range,1-Math.exp(-6*dt)))
 range=arm
 hero.root.visible=!first&&range>H*.51
 cam.position.copy(aim).addScaledVector(back,first?0:range)
 cam.position.y=Math.max(floorAt(cam.position)+.32,cam.position.y)
 const pulse=visuals.reduced?0:shake*Math.min(12,H)*(first?.017:.034)
 cam.position.addScaledVector(up,Math.sin(t*49)*pulse).addScaledVector(right,Math.sin(t*34)*pulse*.54)
 cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw+orbit,bank*(first?.04:.13));cam.fov=61+boost*(first?12:17);cam.updateProjectionMatrix()
 sun.castShadow=quality>0;sun.target.position.copy(pos).addScaledVector(front,25);sun.position.set(74,131,96).add(sun.target.position);sky.position.copy(cam.position);sky.material.uniforms.clock.value=t;fpGun.visible=weapon&&first;fpGun.position.z=-.46+recoil*.1;lod(cam.position,quality);light.intensity=flash*1700
 play.update(dt,pos,t)
 visuals.tick(dt,t,vel,H,boost,charge,first,quality)
 listen(cam,boost,+$('vol').value,charge);r.render(s,cam)
 let a=w.stats,f=a.broken/a.total*100
 $('count').textContent='已破坏  '+a.broken+' / '+a.total+' 区';$('percent').textContent=f.toFixed(2)+'%';$('bar').style.width=f+'%'
 $('combo').textContent=a.combo?'× '+a.combo+' COMBO':'';$('bang').style.opacity=clamp(bang*6,0,1)
 $('mode').textContent=!divine?'校园漫游':weapon?'02　糖果火箭炮':'01　巨薯铁拳';$('state').textContent=H+' 米　·　'+(dive?'急速俯冲':fly?boost>.4?'高速飞行':'自由飞行':'地面')+'　'+Math.round(vel.length())+' m/s'
 $('speed').style.opacity=visuals.reduced?0:Math.max(boost*.8,charge*.45)
 $('flash').style.opacity=visuals.reduced?0:Math.min(.34,flash+charge*.18);
 $('bang').style.transform='rotate(-11deg) scale('+(1+Math.max(0,bang-.26)*1.85)+')';$('cross').className=weapon?'aim':''
 $('charge').style.display=charging?'block':'none';$('meter').style.width=charge*100+'%'
}
$('load').textContent='正在准备光影…'
cam.position.set(86,9,593)
missile.position.set(86,9,580);s.add(missile)
w.warm(missile.position,dir);lod(cam.position,quality)
hero.root.scale.setScalar(H);hero.root.updateMatrixWorld(true)
visuals.tick(0,0,vec(0,0,-125),H,1,1,false,1)
await r.compileAsync(s,cam)
r.render(s,cam)
s.remove(missile);missile.position.setScalar(0);w.reset();visuals.reset()
let last=performance.now(),debt=0
function loop(now){
 let dt=Math.min(.125,(now-last)/1000);last=now
 if(play.photo)play.frame(dt)
 else if(!paused){
  adjust(dt);w.setQuality(quality)
  const tick=1/120
  debt=Math.min(debt+dt,8*tick)
  while(debt>=tick){step(tick);debt-=tick}
  render(dt)
  frames++;elapsed+=dt
 }
 requestAnimationFrame(loop)
}
$('hud').hidden=false;$('load').hidden=true
window.sandboxStats=()=>({...w.stats,...play.stats,divine,quality,charge,impacts,landings,bank,arm,audio:audioState(),dive,frames,fly,paused,H,weapon,first,attack:attack?.k,shots:shots.length,pos:pos.toArray(),speed:vel.length(),draws:r.info.render.calls,tris:r.info.render.triangles,...r.info.memory})
if(new URLSearchParams(location.search).has('qa'))window.testRoom={audioInfo,w,pos,vel,cam,aim(y,p){yaw=y;pitch=p}}
loop(last)





