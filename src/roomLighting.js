import * as T from 'three';
import {weatherLayer} from './weatherLayer.js';
const V=T.Vector3;
const presets={
 // sky, bounce, exposure, window colour, window power, bedside bounce, projected sun, horizontal and vertical slopes
 清晨:[0xddeaff,0xe8bda5,1.48,0xffdeb1,3.6,1.6,.82,-.93,.55],
 正午:[0xe5f4ff,0xe6d7c9,1.96,0xfff7e8,4.4,1.22,1.18,-.27,.9],
 黄昏:[0xc4a1df,0xe59168,1.0,0xff984d,3.5,1.5,1.54,.49,.32],
 星夜:[0xa0befa,0xb8a0af,.81,0x80afff,1.44,1.9,.09,-.53,.58]
};
function readingLamp(model){
 const body=new T.Group();
 body.name='青瓷阅读灯';
 body.position.set(1.489,.741,.211);
 const jade=new T.MeshPhongMaterial({color:0x26726c,specular:0x759790,shininess:25,side:T.DoubleSide});
 const brass=new T.MeshPhongMaterial({color:0xd29951,specular:0xffcb8d,shininess:32});
 const silk=new T.MeshLambertMaterial({color:0xffe3ab,emissive:0xffb34d,side:T.DoubleSide});
 function turn(parent,points,mat){
   const m=new T.Mesh(new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),32),mat);
   parent.add(m);return m;
 }
 turn(body,[[0,0],[.069,0],[.073,.006],[.072,.014],[.05,.021],[.024,.023],[.015,.044],[0,.044]],jade);
 turn(body,[[.073,.006],[.073,.009],[.07,.009]],brass);
 const rail=new T.CatmullRomCurve3([new V(0,.035,0),new V(0,.274,0),new V(-.014,.347,.01),new V(-.058,.367,.04),new V(-.097,.351,.067)]);
 body.add(new T.Mesh(new T.TubeGeometry(rail,24,.006,10,false),brass));
 const shade=new T.Group();shade.position.copy(rail.getPoint(1));shade.rotation.z=-.34;shade.rotation.x=-.23;body.add(shade);
 turn(shade,[[.015,.015],[.018,.002],[.022,-.011],[0,-.011]],brass);
 turn(shade,[[.103,-.085],[.1,-.075],[.079,-.037],[.055,-.016],[.024,-.005],[0,-.005]],jade);
 turn(shade,[[.102,-.082],[.104,-.086],[.104,-.09],[.099,-.09]],brass);
 turn(shade,[[0,-.104],[.057,-.099],[.098,-.09],[.1,-.087]],silk);
 model.add(body);body.updateWorldMatrix(true,true);
 const lamp=new T.SpotLight(0xffc07a,0,1.9,1.04,.72,1.55);
 lamp.position.copy(shade.localToWorld(new V(0,-.117,0)));
 lamp.target.position.set(.927,.733,.613);
 return {body,lamp,silk};
}
function occlusion(signal,draw){
 const field=new T.Data3DTexture(new Uint8Array([0]),1,1,1);
 field.format=T.RedFormat;field.minFilter=field.magFilter=T.LinearFilter;
 field.unpackAlignment=1;field.needsUpdate=true;
 const values={avatarFoot:{value:new T.Vector4(0,-8,0,1)},seat:{value:new V()},roomField:{value:field},sunSlope:{value:new T.Vector2()},sunTint:{value:new T.Color(0)},wetGlass:{value:0},roomTime:{value:0}};
 signal.addEventListener('abort',()=>values.roomField.value.dispose(),{once:true});
 async function load(){
   try{
     const r=await fetch(import.meta.env.BASE_URL+'models/room-ao.bin',{signal});
     if(!r.ok)throw Error('HTTP '+r.status);
     const bytes=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
     if(bytes.length!==180*128*256)throw Error('遮蔽贴图尺寸不匹配');
     if(signal.aborted)return;
     const tex=new T.Data3DTexture(bytes,180,128,256);
     tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
     values.roomField.value=tex;field.dispose();draw();
   }catch(e){if(!signal.aborted)console.warn('室内遮蔽未加载',e)}
 }
 const wrapped=new WeakSet();
 function receive(mat){
   if(wrapped.has(mat)||!mat.isMeshLambertMaterial||mat.transparent)return;
   wrapped.add(mat);
   const old=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>key+'-room-light-v2';
   mat.onBeforeCompile=function(s,r){
     old.call(this,s,r);
     s.uniforms={...s.uniforms,...values};
     s.vertexShader='varying vec3 roomPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
       roomPos=(modelMatrix*vec4(transformed,1.)).xyz;
       #include <project_vertex>`);
     s.fragmentShader=`
       varying vec3 roomPos;
       uniform highp sampler3D roomField;
       uniform vec2 sunSlope;
       uniform vec4 avatarFoot;
       uniform vec3 seat;
       uniform vec3 sunTint;
       uniform float wetGlass,roomTime;
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
       {vec3 roomN=inverseTransformDirection(normal,viewMatrix);
       vec3 probe=(roomPos+vec3(1.78,.04,.04)+roomN*.047)/vec3(3.6,2.56,5.12);
       float occ=texture(roomField,probe).r;
       float ao=1.-smoothstep(.255,.74,occ)*.55;
       vec2 hit=roomPos.xy-vec2(sunSlope.x,-sunSlope.y)*roomPos.z;
       vec2 uv=hit-vec2(.93,1.369);
       vec2 edge=vec2(.79,.671)-abs(uv);
       float softness=.038+.047*roomPos.z;
       float sunArea=smoothstep(-softness,softness,min(edge.x,edge.y));
       float lambert=max(dot(roomN,normalize(vec3(-sunSlope.x,sunSlope.y,-1.))),0.);
       float shimmer=1.+wetGlass*.06*sin(hit.x*66.+sin(hit.y*12.+roomTime*1.7)+roomTime*.81);
       outgoingLight=(outgoingLight+diffuseColor.rgb*sunTint*sunArea*lambert*shimmer)*ao;
       // Soft interior bounce at the entry and above the display ledges.
       vec3 doorDelta=(roomPos-vec3(.15,1.56,5.0))*vec3(.98,1.15,2.5);
       vec3 ledgeDelta=(roomPos-vec3(1.73,1.52,1.88))*vec3(3.,1.23,1.12);
       vec3 musicDelta=(roomPos-vec3(1.72,1.51,4.04))*vec3(3.,1.,1.3);
       float door=max(0.,1.-dot(doorDelta,doorDelta)*.56);
       float ledge=max(0.,1.-dot(ledgeDelta,ledgeDelta)*.55);
       float music=max(0.,1.-dot(musicDelta,musicDelta)*.64);
       vec3 fill=vec3(.32,.207,.125)*door*door+vec3(.13,.16,.205)*ledge*ledge+vec3(.26,.17,.14)*music*music;
       outgoingLight+=ao*fill*(diffuseColor.rgb+.018);
       float dh=avatarFoot.y-roomPos.y;
       if(dh>-.024 && dh<1.65 && roomN.y>.18){
         float radius=.084*avatarFoot.w+.102*max(0.,dh);
         vec2 pos=(roomPos.xz-avatarFoot.xz+vec2(.046,-.085)*max(0.,dh))/vec2(radius,radius*1.12);
         float alpha=.52/(1.+dh*2.85)*(1.-smoothstep(1.22,1.65,dh));
         outgoingLight*=1.-alpha*exp(-1.58*dot(pos,pos))*smoothstep(.18,.81,roomN.y);
       }
       if(roomPos.y<.006&&seat.y>0.){
         vec2 delta=(roomPos.xz-seat.xz)/vec2(.44,.39);
         outgoingLight*=1.-.32*exp(-1.9*dot(delta,delta));
       }
       }
       #include <opaque_fragment>`);
   };
 }
 return {values,load,receive};
}
export function roomLighting({scene,model,signal,draw,reduced}){
 const sky=new T.HemisphereLight(),windowLight=new T.PointLight(0xffffff,1,4.9,1.47);
 windowLight.position.set(.79,1.54,.085);
 const bedside=new T.PointLight(0xffce91,1,2.8,1.5);
 bedside.position.set(-.93,2.08,.91);
 const top=new T.PointLight(0xffe4bd,0,5.2,1.4);top.position.set(-.015,1.79,2.985);
 const {body,lamp,silk}=readingLamp(model);
 scene.add(sky,windowLight,bedside,top,lamp,lamp.target);
 const lights=[sky,windowLight,bedside,top,lamp];
 const ao=occlusion(signal,draw),u=ao.values,weather=weatherLayer(scene,signal);
 const controls=new Map();
 const chair=model.children.find(o=>o.name.includes('书桌椅'));
 const porcelain={value:new T.Color()},rimTint={value:new T.Color()};
 const $=id=>document.getElementById(id);
 const rings=new T.MeshLambertMaterial({color:0xffedd9,emissive:0xffd9a4});
 let level=2,ceiling=false,phase='星夜',wet=false,ambient=true,until=0;
 const targets=lights.map(()=>({color:new T.Color(),power:0}));
 const bounce=new T.Color(),sun=new T.Color(),slope=new T.Vector2();
 const setting=['关','微光','阅读','明亮'];
 function updateControls(){
   $('lamp').textContent='台灯 · '+setting[level];
   $('ceiling').textContent='顶灯 · '+(ceiling?'开':'关');
   for(const [key,on] of [['lamp',level>0],['ceiling',ceiling],['rain',wet],['ambient',ambient]])$(key).setAttribute('aria-pressed',String(on));
   $('ambient').textContent=ambient?'环境声 · 开':'环境声 · 关';
   for(const el of document.querySelectorAll('[data-phase]'))el.setAttribute('aria-pressed',String(el.dataset.phase===phase));
   const [hemi,ground,power,day,energy,side,beam,x,y]=presets[phase];
   const overcast=new T.Color(0x93a9cc);
   bounce.set(ground).lerp(overcast,wet ? .48 : 0);
   slope.set(x,y);sun.set(day).multiplyScalar(wet?beam*.092:beam);
   targets[0].color.set(hemi).lerp(overcast,wet ? .64 : 0);targets[0].power=power*(wet ? .8 : 1);
   targets[1].color.set(day).lerp(overcast,wet ? .8 : 0);targets[1].power=energy*(wet ? .61 : 1);
   targets[2].color.set(phase==='正午'?0xfff0d6:0xffbc79);targets[2].power=side;
   targets[3].color.copy(top.color);targets[3].power=ceiling?2.86:0;
   targets[4].color.copy(lamp.color);targets[4].power=[0,.39,1.16,1.86][level];
   until=performance.now()+950;draw();
 }
 function cycle(){level=(level+1)%4;updateControls()}
 function toggle(){ceiling=!ceiling;updateControls()}
 for(const [id,handler] of [['lamp',cycle],['ceiling',toggle],['rain',()=>{wet=!wet;updateControls()}],['ambient',()=>{ambient=!ambient;updateControls()}]]){
   $(id).addEventListener('click',handler,{signal});
 }
 for(const el of document.querySelectorAll('[data-phase]'))el.addEventListener('click',()=>{phase=el.dataset.phase;updateControls()},{signal});
 // The hot areas are the actual fixture surfaces, shared by mouse and flight targeting.
 const deskAction={book:{get title(){return '台灯 · 切到'+setting[(level+1)%4]}},activate:cycle};
 const topAction={book:{get title(){return ceiling?'关闭顶灯':'打开顶灯'}},activate:toggle};
 body.traverse(o=>{if(o.isMesh)controls.set(o,()=>deskAction)});
 model.traverse(o=>{
   if(!o.isMesh)return;
   if(o.name.startsWith('环形灯管'))o.material=rings;
   if(/^(边沿|中央灯座|顶盘)$/.test(o.name)){
     o.material=o.material.clone();
     o.material.color.set(0xc4b9a1);
   }
   if(/^(环形灯管|中央灯座|顶盘|拉绳座|棉绳001)/.test(o.name))controls.set(o,()=>topAction);
   if(!controls.has(o)&&!o.material.name.includes('甜点'))ao.receive(o.material);
 });
 updateControls();
 let last=0;
 function update(now,room,camera){
   if(chair?.visible)u.seat.value.copy(chair.position);else u.seat.value.setScalar(0);
   const k=!last||now>=until||reduced.matches?1:1-Math.exp(-Math.min(now-last,130)*.0065);
   last=now;
   lights.forEach((l,i)=>{l.color.lerp(targets[i].color,k);l.intensity+=(targets[i].power-l.intensity)*k});
   sky.groundColor.lerp(bounce,k);
   u.sunSlope.value.lerp(slope,k);u.sunTint.value.lerp(sun,k);
   u.wetGlass.value+=(Number(wet)-u.wetGlass.value)*k;
   u.roomTime.value=reduced.matches?0:now*.001;
   silk.emissiveIntensity=lamp.intensity*1.45;
   rimTint.value.copy(windowLight.color).lerp(sky.color,.34).multiplyScalar(.16+.055*windowLight.intensity);
   porcelain.value.copy(sky.color).multiplyScalar(.43*sky.intensity);
   porcelain.value.r+=lamp.intensity*.53+top.intensity*.087+.07;
   porcelain.value.g+=lamp.intensity*.32+top.intensity*.072+.05;
   porcelain.value.b+=lamp.intensity*.13+top.intensity*.065+.05;
   rings.emissiveIntensity=top.intensity*.51;
   const visible=weather.update(u.roomTime.value,u.wetGlass.value,phase,lamp.intensity,room,camera,k);
   return {fading:now<until&&!reduced.matches,moving:visible&&!reduced.matches};
 }
 function snapshot(){return {level,ceiling,phase,wet,ambient}}
 function restore(s){
   if(!s||!Object.hasOwn(presets,s.phase)||![0,1,2,3].includes(s.level))return;
   ({level,ceiling,phase,wet,ambient}=s);updateControls();
 }
 return {snapshot,restore,foot:u.avatarFoot.value,rimTint,porcelain,controls,update,load:ao.load,receive:ao.receive,get ambient(){return ambient},get wet(){return wet},get phase(){return phase},get ready(){return u.roomField.value.image.width>1}};
}
