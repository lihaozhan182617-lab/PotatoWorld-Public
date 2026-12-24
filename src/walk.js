import {flightSpace} from './flightSpace.js';
import {eyeHeight as eye} from './mirror.js';
import * as T from 'three';
import './walk.css';

const clamp=T.MathUtils.clamp;
export function exploration({life,canvas,camera,model,draw,signal,mode,changeView,interact}){
 const $=id=>document.getElementById(id);
 const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal});
 const chair=model.children.find(m=>m.name.includes('书桌椅'));
 const space=flightSpace(chair);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const keys=new Set(),angles=new T.Euler(0,0,0,'YXZ');
 const speed=new T.Vector2(),wish=new T.Vector2();
 let enabled=false,prior='room',pausedForItem=false,ready=false;
 let yaw=0,pitch=0,step=0,bob=0,last=0,altitude=eye,climb=0;

 const body=new T.Vector3(),offset=new T.Vector3(),ray=new T.Raycaster();
 ray.layers.enable(30);
 const solid=[];
 function addObstacles(root){root.traverseVisible(o=>{
   if(!o.isMesh)return;
   const box=new T.Box3().setFromObject(o);
   if(box.getSize(new T.Vector3()).length()>.12)solid.push({o,box});
 })}
 addObstacles(model);
 const hitPoint=new T.Vector3();
 function clearance(origin,dir,max){
   ray.set(origin,dir);
   for(const {o,box} of solid){
     if(!o.visible||!box.containsPoint(origin)&&(!ray.ray.intersectBox(box,hitPoint)||hitPoint.distanceTo(origin)>max))continue;
     ray.far=max;
     const hit=ray.intersectObject(o,false)[0];
     if(hit)max=hit.distance;
   }
   return max;
 }
 let third=false,boom=0,landing=null,lift=0,gap=0;
 let onChair=false;
 function settle(){
   if(landing!==null){landing=null;onChair=false;return}
   const down=new T.Vector3(0,-1,0);
   const probe=body.clone();
   let height=0;
   for(const [x,z] of [[0,0],[-.054,0],[.054,0],[0,.054],[0,-.054]]){
     probe.copy(body);probe.x+=x;probe.z+=z;
     height=Math.max(height,body.y-clearance(probe,down,body.y));
   }
   if(height+.126>body.y+.0001)return;

   const safe=body.clone();space.move(safe,0,-3,0);
   // Avoid a floating landing when only the edge of a collision box is below us.
   if(safe.y-height>.23)return;
   landing=height+.126;
   onChair=chair?.visible&&Math.abs(safe.y-.89)<.001;
   lift=Math.max(landing,safe.y);
   speed.set(0,0);climb=bob=0;
 }
 const locked=()=>document.pointerLockElement===canvas;
 const walking=()=>enabled&&mode()==='Exploration'&&locked();
 function clear(){
   keys.clear();speed.set(0,0);last=0;climb=0;
   yaw=angles.y;pitch=angles.x;
 }
 function release(){
   clear();
   if(locked())document.exitPointerLock();
 }
 function failed(){
   $('reason').textContent='请允许锁定鼠标，稍后重试';
   draw();
 }
 function lock(){
   if(!enabled||pausedForItem||locked())return;
   $('reason').textContent='已暂停';
   canvas.focus({preventScroll:true});
   try{canvas.requestPointerLock()?.catch(failed)}catch{failed()}
 }
 function suspend(){
   if(!enabled)return;
   pausedForItem=true;release();$('walk').hidden=true;
 }
 const first=$('firstFlight');
 const guideKey='room33-flight-guide-v1';
 let guideStep=0,guideTimer;
 try{if(localStorage.getItem(guideKey))guideStep=3}catch{}
 function advanceGuide(step){
   clearTimeout(guideTimer);
   guideStep=step;
   first.hidden=step===3;
   if(step===3){
     try{localStorage.setItem(guideKey,'1')}catch{}
     return;
   }
   first.textContent=['移动鼠标看向想去的地方，按 W 向前飞','试试 Q 上升、E 下降，或按 V 看看小土豆','对准物品，按 F 或单击互动。按 Esc 暂停'][step];
   guideTimer=setTimeout(()=>advanceGuide(step+1),step===2?5400:6800);
 }
 signal.addEventListener('abort',()=>clearTimeout(guideTimer),{once:true});
 function showHint(item){
   const hint=$('hint');
   hint.hidden=!item;
   if(item&&guideStep===1)advanceGuide(2);
   if(item&&hint.textContent!=='F　·　'+item.book.title)hint.textContent='F　·　'+item.book.title;
 }
 function start(view){
   third=false;boom=gap=lift=0;onChair=false;landing=null;prior=view;enabled=true;ready=false;pausedForItem=false;
   bob=step=0;clear();showHint(null);
   changeView(view==='mirror'?'mirror':'walk');lock();
 }
 listen($('resume'),'click',lock);
 function stop(restore=true){
   enabled=false;camera.layers.disable(1);release();$('walk').hidden=true;
   if(restore)changeView(prior);
 }
 listen($('quit'),'click',()=>stop());
 listen(document,'pointerlockerror',failed);
 listen(document,'pointerlockchange',()=>{
   if(locked()&&(!enabled||pausedForItem))release();
   clear();
   if(enabled&&locked()&&guideStep<3)advanceGuide(guideStep);
   else{clearTimeout(guideTimer);first.hidden=true}
   draw();
 });
 listen(window,'blur',()=>{if(enabled){release();draw()}});
 signal.addEventListener('abort',release,{once:true});
 listen(document,'mousemove',e=>{
   if(!walking()||!ready)return;
   yaw-=e.movementX*.0021;
   pitch=clamp(pitch-e.movementY*.0021,-1.46,1.46);
   draw();
 });
 listen(window,'keydown',e=>{
   if(!walking()||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Escape'){release();draw();return}
   if(!ready||e.repeat)return;
   if(guideStep===0&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code))advanceGuide(1);
   else if(guideStep===1&&['KeyQ','KeyE','KeyV'].includes(e.code))advanceGuide(2);
   else if(guideStep===2&&e.code==='KeyF')advanceGuide(3);
   if(e.code==='KeyV'){third=!third;draw()}
   if(e.code==='KeyR'){settle();draw()}
   if(e.code==='KeyF')interact();
   if(['KeyW','KeyS','KeyD','KeyA','KeyQ','KeyE'].includes(e.code)){
     e.preventDefault();keys.add(e.code);draw();
   }
 });
 listen(window,'keyup',e=>keys.delete(e.code));

 function update(now){
   if(!enabled||mode()!=='Exploration')return false;
   if(!ready){
     body.copy(camera.position);altitude=body.y;
     angles.setFromQuaternion(camera.quaternion,'YXZ');
     clear();ready=true;
   }
   if(pausedForItem){
     pausedForItem=false;
     if(navigator.userActivation?.isActive&&document.hasFocus())lock();
   }
   $('walk').hidden=false;
   $('pause').hidden=locked();$('aim').hidden=$('keys').hidden=!locked();
   if(!locked())return false;
   const cameraDt=last?clamp((now-last)/1000,0,.16):1/60;
   const dt=Math.min(.055,cameraDt);
   last=now;
   const gain=reduced.matches?1:1-Math.exp(-35*dt);
   angles.y+=(yaw-angles.y)*gain;angles.x+=(pitch-angles.x)*gain;
   const turning=Math.abs(yaw-angles.y)+Math.abs(pitch-angles.x)>.00005;
   if(!turning){angles.y=yaw;angles.x=pitch}
   camera.quaternion.setFromEuler(angles);
   wish.set(keys.has('KeyD')-keys.has('KeyA'),keys.has('KeyS')-keys.has('KeyW')).normalize().multiplyScalar(life.boost?2.03:1.38);
   speed.lerp(wish,1-Math.exp(-19*dt));
   if(speed.lengthSq()<.00001)speed.set(0,0);
   const c=Math.cos(angles.y),s=Math.sin(angles.y),p=body;
   if(onChair&&!chair.visible&&landing!==null){onChair=false;landing=null;settle()}
   if(keys.size){landing=null;onChair=false}
   const resting=landing!==null||altitude<lift-.0001;
   if(resting){
     const target=landing??lift;
     altitude+=clamp(target-altitude,-1.32*dt,1.32*dt);
     if(Math.abs(target-altitude)<.0001){altitude=target;if(landing!==null)life.earn('land')}
     p.y=altitude;
     speed.set(0,0);
   }else{
   lift=0;
   const x=p.x,z=p.z;
   // W/S follow the sight line. A/D and precision lift stay world-level.
   const along=speed.y*Math.cos(angles.x);
   const dx=(c*speed.x+s*along)*dt;
   const dz=(c*along-s*speed.x)*dt;
   const vertical=Number(keys.has('KeyQ'))-Number(keys.has('KeyE'));
   if(!vertical||vertical*climb<0)climb=0;
   climb+=(vertical*.72-climb)*(1-Math.exp(-13*dt));
   p.y=altitude;
   space.move(p,dx,(climb-speed.y*Math.sin(angles.x))*dt,dz);
   altitude=p.y;
   const moved=Math.hypot(p.x-x,p.z-z);
   step+=moved*11;
   const amplitude=!reduced.matches&&moved>.0001 ? .002 : 0;
   bob+=(amplitude-bob)*(1-Math.exp(-12*dt));
   if(bob<.00005)bob=0;
   if(bob)space.move(p,0,Math.sin(step)*bob,0);
   }
   const targetBoom=third?1:0;
   boom+=clamp(targetBoom-boom,-cameraDt*4,cameraDt*4);
   offset.set(0,.163,.73).applyQuaternion(camera.quaternion);
   const length=offset.length()*boom;
   offset.normalize();
   // Retract immediately on obstruction and ease back out when clear.
   let allowed=length?space.cameraLimit(p,offset,length+.002):0;
   if(allowed>0)allowed=Math.min(allowed,Math.max(0,clearance(p,offset,allowed+.064)-.064));
   gap=allowed<gap||reduced.matches?allowed:Math.min(allowed,gap+cameraDt*2.65);
   const extending=gap<allowed;
   camera.position.copy(p).addScaledVector(offset,gap);
   // camera and player have independent origins
   if(gap>.245)camera.layers.enable(1);else if(gap<.205)camera.layers.disable(1);
   return extending||boom!==targetBoom||resting&&altitude!==(landing??lift)||turning||speed.lengthSq()>0||bob>0||keys.size>0;
 }
 function snapshot(){
   return enabled&&ready?{p:body.toArray(),yaw:angles.y,pitch:angles.x,third,boom,gap,prior,landing,lift,onChair,altitude,visible:camera.layers.isEnabled(1)}:null;
 }
 function restore(s){
   if(!s)return;
   body.fromArray(s.p);angles.set(s.pitch,s.yaw,0,'YXZ');clear();
   ({third,boom,gap,prior,landing,lift,onChair,altitude}=s);
   enabled=ready=true;
   if(s.visible)camera.layers.enable(1);
   $('reason').textContent='已返回书房';
 }
 return {snapshot,restore,addObstacles,body,stop,release,lock,get landed(){return landing!==null&&altitude===landing},get third(){return camera.layers.isEnabled(1)},get flying(){return speed.length()+Math.abs(climb)},start,update,showHint,suspend,walking,get enabled(){return enabled}};
}
