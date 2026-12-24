import {dragonPose} from './dragon.js';
import * as T from 'three';

// Both characters live in room coordinates. Only their meshes animate.
export function neighbors({model,dragon,camera,life,draw,signal}){
 const base=import.meta.env.BASE_URL;
 const cap=model.getObjectByName('卡皮巴拉'),rabbit=model.getObjectByName('武士兔');
 cap.visible=rabbit.visible=false;
 const sm=T.MathUtils.smoothstep;
 const laugh=new Audio(base+'voices/dragon.wav');
 laugh.preload='none';laugh.volume=.84;
 dragon.name='奶龙';
 dragon.position.set(cap.position.x,.002,cap.position.z);
 dragon.rotation.y=-.86;
 dragon.scale.setScalar(2.47);
 const poseDragon=dragonPose(dragon);
 model.add(dragon);
 const clip=document.createElement('video');
 clip.preload="none";clip.src=base+'models/dog.mp4';clip.muted=true;clip.playsInline=true;
 clip.volume=.72;
 const map=new T.VideoTexture(clip);
 // Remove the cream backdrop while retaining the coloured beat graphics.
 const material=new T.ShaderMaterial({
   uniforms:{movie:{value:map},show:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform sampler2D movie;uniform float show;
   void main(){
     vec3 rgb=texture2D(movie,st).rgb;
     float d=distance(rgb,vec3(.995,.953,.85));
     float core=1.-smoothstep(.123,.157,length((st-vec2(.5,.565))*vec2(.83,1.)));
     float a=mix(smoothstep(.154,.258,d),smoothstep(.054,.117,d),core);
     if(rgb.r-rgb.b>.20)a=max(a,smoothstep(.20,.26,rgb.r-rgb.b));
     float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
     a*=smoothstep(.0,.075,edge);
     if(a<.04)discard;
     gl_FragColor=vec4(rgb,a*show);
   }`
 });
 material.forceSinglePass=true;
 const dog=new T.Mesh(new T.PlaneGeometry(.32,.3911),material);
 dog.name='大狗';dog.position.set(1.675,1.917,2.209);model.add(dog);
 // Ignore transparent margins when picking the billboard.
 const raycast=dog.raycast;
 dog.raycast=function(ray,hits){
   const local=[];raycast.call(this,ray,local);
   for(const hit of local)if(Math.hypot((hit.uv.x-.5)/.34,(hit.uv.y-.5)/.33)<1)hits.push(hit);
 };
 const shadow=new T.Mesh(new T.CircleGeometry(.09,32),new T.MeshBasicMaterial({color:0x382317,transparent:true,opacity:.24,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.scale.x=.42;shadow.position.set(1.671,1.801,2.21);
 shadow.raycast=()=>{};model.add(shadow);
 const dragonShadow=shadow.clone();
 dragonShadow.position.set(1.47,.003,4.80);dragonShadow.scale.set(1.06,1.2,1);dragonShadow.raycast=()=>{};
 model.add(dragonShadow);
 let playing=false;
 function idle(){
   playing=false;clip.muted=true;clip.currentTime=0;
   clip.play().catch(()=>{});
   draw();
 }
 clip.addEventListener('loadeddata',()=>{material.uniforms.show.value=1;draw()},{signal});
 clip.addEventListener('ended',()=>{life.earn('dog');idle()},{signal});
 clip.addEventListener('timeupdate',()=>{if(!playing&&clip.currentTime>1.03)clip.currentTime=.02},{signal});
 function perform(){
   if(playing)return idle();
   life.audio.attach(clip,'dog');playing=true;clip.currentTime=0;clip.muted=false;
   clip.play().catch(idle);draw();
 }
 function giggle(){
   if(!laugh.paused)return;
   life.audio.attach(laugh,'dragon');laugh.currentTime=0;
   laugh.play().catch(()=>{});draw();
 }
 laugh.addEventListener('ended',()=>{life.earn('laugh');poseDragon(performance.now()/1000,0,false,0);draw()},{signal});
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 let inView=false;
 function update(now,dormant=false){
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const seeDog=frustum.intersectsObject(dog)&&!document.hidden;
   inView=seeDog||frustum.intersectsObject(dragon);
   if(!playing&&!dormant&&seeDog&&clip.paused)clip.play().catch(()=>{});
   if(!playing&&(dormant||!seeDog)&&!clip.paused)clip.pause();
   const t=now/1000;
   const age=(now-(life.times.pop??-Infinity))/1000;
   const jump=Math.sin(Math.PI*sm(age,0,.51));
   const u=laugh.currentTime;
   const active=!laugh.paused;
   poseDragon(t,u,active,jump);
   dog.rotation.y=Math.atan2(camera.position.x-dog.position.x,camera.position.z-dog.position.z);
   const bounce=Math.sin(t*5.24);
   dog.rotation.z=playing?0:.039*Math.sin(t*2.62);
   dog.position.y=1.917+(playing?0:.005*bounce);
   dog.scale.set(1,playing?1:1+.028*bounce,1);
   return active||playing;
 }
 signal.addEventListener('abort',()=>{
   for(const m of [clip,laugh]){m.pause();m.removeAttribute('src');m.load()}
   map.dispose();
 },{once:true});
 return {dog,dragon,get inView(){return inView},perform,giggle,update,get playing(){return playing},get laughing(){return !laugh.paused}};
}
