import * as T from 'three';
import {drinks} from './drinks.js';
import {chase} from './chase.js';
import {music} from './music.js';

const V=T.Vector3,sm=T.MathUtils.smoothstep;
const pose=(eye,at,fov)=>({p:new V(...eye),at:new V(...at),fov});
const headphones=pose([1.352,1.24,.969],[1.689,1.222,.94],43);
export function episodes({life,model,camera,play,targets,draw,signal}){
 const $=id=>document.getElementById(id);
 const bar=$('specialBar'),toast=$('toast'),places=$('places');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let timer,session=null,player;
 function say(text,ms=1700){
   clearTimeout(timer);toast.textContent=text;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,ms);
 }
 const sound=new Audio();
 function voice(){
   life.audio.voice(sound);sound.pause();sound.src=import.meta.env.BASE_URL+'voices/yeah.wav';
   sound.playbackRate=1.28;
   sound.play().catch(e=>{if(e.name!=='AbortError')say('录音无法播放')});
 }
 signal.addEventListener('abort',()=>{clearTimeout(timer);sound.pause();sound.removeAttribute('src')},{once:true});
 // room33: keep the hanger around the chess peg, then lay the links
 // against the board. Angle the tail away from the lower protruding pieces.
 const pin=new V(.2193,1.562,4.9573);
 const axis=new V(0,0,1);
 for(const obj of model.children){
   if(obj.name.includes('扣环')&&obj.name.includes('棋子')){
     obj.rotateX(-.60);obj.position.z=5.022;
   }else if(obj.name.includes('扣环')||obj.name.includes('人像吊牌')){
     obj.position.sub(pin).applyAxisAngle(axis,-.34).add(pin);
     obj.position.z+=.066;
     obj.rotateOnWorldAxis(axis,-.34);
     if(obj.name.includes('双圈')||obj.name.includes('颈链'))obj.scale.z*=.32;
   }
 }
 model.updateMatrixWorld(true);
 const drinksBar=drinks(model,play),story=chase(model,play,voice,life.pals.giggle);
 let pourOrSip=null,robbery=null;
 function run(type,anim){
   const event={type,anim,start:performance.now()};
   if(type==='Chase'){life.chasing=true;robbery=event}else pourOrSip=event;
   play('unlock');draw();
 }
 function tick(now){
   for(const event of [robbery,pourOrSip]){
     if(!event)continue;
     const t=Math.max(0,(now-event.start)/1000);
     event.anim.frame(t);
     if(t<event.anim.duration)continue;
     event.anim.end();
     if(event===robbery){life.chasing=false;life.earn('chase');robbery=null}
     else{
       if(event.type==='Sip')life.drink(drinksBar.name);
       pourOrSip=null;
     }
   }
   return !!(robbery||pourOrSip);
 }
 life.idle=(t,p,saw)=>{
   const pulse=player?.beat()||0;
   if(!pourOrSip)drinksBar.idle(t,p,pulse);
   if(!robbery)story.idle(t,p,saw);
   if(pulse>.28)life.earn('beat');
 };
 function bind(mesh,resolve){
   mesh.traverse(m=>{if(m.isMesh)targets.set(m,resolve)});
 }
 const action=(title,activate,exclusive=false)=>({book:{title},activate,exclusive});
 const dog=action('大狗 · 播放',life.pals.perform);
 const stopDog=action('大狗 · 停止',life.pals.perform);
 const dragon=action('奶龙 · 捧腹大笑',life.pals.giggle);
 bind(life.pals.dragon,()=>dragon);
 bind(life.pals.dog,()=>life.pals.playing?stopDog:dog);
 function begin(){
   sound.pause();play('unlock');
   session={type:'Music',start:performance.now(),rest:{p:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov}};
   places.hidden=true;bar.hidden=false;toast.hidden=true;
   $('specialTitle').textContent='戴上耳机';
   $('skipScene').textContent='取消';
   draw();
 }
 const busyCup=action('杯里还有饮料',()=>say('先喝完杯里的'+drinksBar.name+'，还剩 '+drinksBar.count+' 口'));
 const options=drinksBar.birds.map(b=>{
   const item=action(b.name+'鸡 · 倒一杯',()=>{if(!pourOrSip)run('Pour',drinksBar.pour(b))});
   const resolve=()=>drinksBar.count?busyCup:item;
   bind(b.mesh,resolve);
   return resolve;
 });
 const empty=action('空杯 · 请小鸡倒饮料',()=>say('点击可乐鸡、雪碧鸡或书架上的芬达鸡'));
 const sips=Array.from({length:drinksBar.capacity},(_,i)=>action('喝一口 · 剩 '+(i+1)+' 口',()=>{if(!pourOrSip)run('Sip',drinksBar.sip())}));
 for(const part of drinksBar.cupParts)bind(part,()=>sips[drinksBar.count-1]||empty);
 const rat=action('痞子鼠鼠 · 偷烟',()=>{if(!robbery)run('Chase',story.start())});
 bind(story.rat,()=>rat);
 const listen=action('耳机 · 夜の音',()=>{
   player??=music(signal,finish,life.audio,playing=>{life.listening=playing;if(playing)life.earn("beat");draw()});
   begin();
 },true);
 bind(model.getObjectByName('Headphones'),()=>listen);
 function finish(){
   if(!session||session.leave)return;
   player.close();
   bar.hidden=true;
   session.leave={at:performance.now(),p:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov};
   draw();
 }
 $('skipScene').addEventListener('click',finish,{signal});
 function update(now,aspect){
   const s=session;
   camera.aspect=aspect;
   if(s.leave){
     const u=reduced.matches?1:sm(now-s.leave.at,0,580);
     camera.position.lerpVectors(s.leave.p,s.rest.p,u);
     camera.quaternion.slerpQuaternions(s.leave.q,s.rest.q,u);
     camera.fov=T.MathUtils.lerp(s.leave.fov,s.rest.fov,u);
     if(u===1){
       camera.position.copy(s.rest.p);camera.quaternion.copy(s.rest.q);camera.fov=s.rest.fov;
       session=null;places.hidden=false;
     }
   }else{
     const u=reduced.matches?1:sm(now-s.start,0,790);
     const frame=headphones;
     const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(frame.p,frame.at,camera.up));
     camera.position.lerpVectors(s.rest.p,frame.p,u);
     camera.position.y+=.095*Math.sin(u*Math.PI);
     camera.quaternion.slerpQuaternions(s.rest.q,q,u);
     camera.fov=T.MathUtils.lerp(s.rest.fov,frame.fov,u);
     if(u===1&&!s.open){bar.hidden=true;player.open();s.open=true}
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   return !s.open||!!s.leave;
 }
 return {options,listen,rat,finish,update,tick,get chasing(){return !!robbery},get drinking(){return pourOrSip?.type},get busy(){return !!session},get mode(){return session?.type}};
}
