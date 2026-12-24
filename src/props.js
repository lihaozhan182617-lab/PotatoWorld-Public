import {balloonChair} from './balloons.js';
import {episodes} from './episodes.js';
import {attachSaw} from './saw.js';
import * as T from 'three';
import {propAudio} from './propAudio.js';

// The original Tripo mesh includes sauce, berries and porcelain in one primitive.
// Use the clean lathed porcelain surface around the original edible mesh.
function prepareDessert(mesh,light){
 const progress={value:0};
 mesh.material=mesh.material.clone();
 mesh.material.side=T.DoubleSide;
 function shade(material,plate){
 material.customProgramCacheKey=()=> "dessert-bites-"+plate;
 material.onBeforeCompile=shader=>{
   shader.uniforms.bites=progress;shader.uniforms.dishLight=light;
   shader.vertexShader='varying vec3 dishPoint;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
    '#include <worldpos_vertex>\ndishPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader='varying vec3 dishPoint; uniform float bites;uniform vec3 dishLight;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     vec2 p=dishPoint.xz-vec2(1.287,.597);
     float r=length(p);
     float a=length(p-vec2(.081,.025))-.003*sin(p.y*255.);
     float b=length(p-vec2(-.055,.095))-.003*sin(p.x*270.);
     bool eaten=a<.067*min(bites,1.) || b<.108*clamp(bites-1.,0.,1.) || r<.108*(bites-2.);
     if (!${plate} && eaten && r<.097 && dishPoint.y>.746) discard;
   `).replace('#include <opaque_fragment>',`
     float rim=1.-smoothstep(.00035,.0014,abs(r-.112));
     float band=1.-smoothstep(.0005,.0018,abs(r-.118));
     vec3 porcelain=mix(vec3(.69,.66,.565),vec3(.95,.872,.724),smoothstep(.08,.119,r));
     porcelain=mix(porcelain,vec3(.027,.089,.145),rim*.88+band);
     float scallop=length(vec2(fract(atan(p.y,p.x)*7.6394+.5)-.5,(r-.105)*70.));
     porcelain=mix(porcelain,vec3(.069,.225,.25),1.-smoothstep(.102,.158,scallop));
     if (${plate}) {
       float sauce=1.-smoothstep(.072,.088,r+.003*sin(226.*p.x)*sin(181.*p.y));
       outgoingLight=mix(porcelain,vec3(.24,.012,.025),eaten?0.:sauce);
     } else {
       // The imported UV islands bleed at the berry edges. Tie the glazes
       // to the raised portions of the dish and keep the sculpted face.
       vec2 uv=dishPoint.xz-vec2(1.287,.597);
       float h=dishPoint.y;
       float syrup=.5+.25*sin(uv.x*287.+sin(uv.y*130.))+.25*sin(uv.y*338.+uv.x*48.);
       vec3 glaze=mix(vec3(.205,.012,.022),vec3(.57,.041,.034),syrup*.42+smoothstep(.751,.77,h)*.55);
       vec2 berryP=uv-vec2(-.055,-.01);
       if(uv.y<-.039)berryP=uv-vec2(-.008,-.057);
       else if(uv.y>.026)berryP=uv-vec2(.016,.043);
       else if(uv.x>.025)berryP=uv-vec2(.052,-.004);
       float berry=1.-smoothstep(.014,.022,length(berryP));
       vec3 skin=mix(vec3(.034,.004,.022),vec3(.28,.019,.056),smoothstep(.76,.792,h));
       float d=length(berryP+vec2(.005,.006));
       skin+=vec3(.45,.255,.24)*(1.-smoothstep(.001,.0035,d));
       glaze=mix(glaze,skin,berry);
       vec2 center=uv-vec2(.007,-.016);
       float mound=length(vec2(center.x*1.22+center.y*.3,center.y*.85));
       float ice=(1.-smoothstep(.034,.04,mound))*smoothstep(.764,.782,h);
       vec3 mousse=mix(vec3(.56,.093,.074),vec3(1.,.49,.28),smoothstep(.779,.812,h));
       mousse*=.95+.05*sin(center.x*235.+sin(center.y*161.));
       glaze=mix(glaze,mousse,ice);
       glaze*=.82+.18*abs(dot(normal,normalize(vViewPosition)));
       glaze=mix(glaze,diffuseColor.rgb,ice*.205+.06);
       outgoingLight=mix(glaze,porcelain,smoothstep(.078,.089,r));
       if(r>.092) discard;
     }
     outgoingLight*=dishLight;
     #include <opaque_fragment>
   `);
 };
 }
 shade(mesh.material,false);
 const profile=[[0,.749],[.071,.749],[.086,.752],[.097,.758],[.11,.76],[.117,.765],[.122,.767],[.123,.765]];
 const base=new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),72),
   new T.MeshLambertMaterial({color:0xfff7ee,side:T.DoubleSide}));
 base.position.set(1.287,0,.597);
 mesh.parent.add(base);
 shade(base.material,true);
 return {progress,base};
}

const tuning=['E2','A2','D3','G3','B3','E4'];
function stringPoint(y,i){
 const along=(y-1.44)/.36;
 const z=4.046+.040*along+(i-2.5)*(.0106-.0016*along);
 return new T.Vector3(1.627+.014*along,y,z);
}
export function roomProps({life,model,camera,draw,signal,onEclipse}){
 const chair=model.children.find(m=>m.name.includes('书桌椅'));
 const cake=model.children.find(m=>m.name.includes('霸王之卵甜点'));
 const saw=model.children.find(m=>m.name.includes('恶魔电锯'));
 const {base,progress}=prepareDessert(cake,life.lighting.porcelain);
 let pops=0;
 const sound=propAudio(signal,life);
 function play(action,...args){
   if(action==='pop'||action==='saw'){life.effect(action);life.earn(action)}
   if(action==='pop'&&++pops===5)life.earn('chair');
   if(action==='bite')life.effect('bite');
   if(action==='bite'&&args[0]===3)life.earn('cake');
   if(action==='string'){life.earn('guitar');life.effect('string')}
   return sound(action,...args);
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let bites=0,lastBite=0;
 const litUntil=Array(6).fill(0);
 const strings=tuning.map((note,i)=>{
   const line=new T.Mesh(new T.CylinderGeometry(.0015,.0015,1,6),new T.MeshBasicMaterial({color:0xffce68}));
   const a=stringPoint(1.394,i),b=stringPoint(1.824,i);
   line.position.lerpVectors(a,b,.5);line.scale.y=a.distanceTo(b);
   line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
   line.position.x-=.01;line.visible=false;model.add(line);
   return line;
 });
 function pluck(i,delay=0){
   play('string',i,delay);
   litUntil[i]=performance.now()+170+delay*1000;
   draw();
 }
 function stringAt(point){
   if(point.y<1.39)return -1;
   const d=point.z-stringPoint(point.y,2.5).z;
   if(Math.abs(d)>.039)return null;
   const pitch=stringPoint(point.y,1).z-stringPoint(point.y,0).z;
   return T.MathUtils.clamp(Math.round(d/pitch+2.5),0,5);
 }
 const targets=new Map(life.lighting.controls);
 const action=(title,activate)=>({book:{title},activate});
 targets.set(chair,balloonChair(chair,play,draw));
 function summon(){onEclipse();play('eclipse')}
 const dessert=Array.from({length:3},(_,i)=>action('吃一口 · 剩 '+(3-i)+' 口',()=>{
   if(bites>=3)return;
   bites++;lastBite=performance.now();play('bite',bites);draw();
   if(bites===3)summon();
 }));
 const plateMemory=action('触碰空盘 · 蚀之刻',summon);
 const eat=()=>dessert[bites]||plateMemory;
 targets.set(cake,eat);targets.set(base,eat);
 for(const m of model.children)if(/^(叉齿|弧柄)/.test(m.name))targets.set(m,eat);
 const motor=attachSaw(saw,play,draw,reduced);
 const engine=action('启动电锯',motor.activate);
 const notes=tuning.map((n,i)=>({...action('第 '+(6-i)+' 弦 · '+n+'　按住左右扫弦',()=>pluck(i)),string:i}));
 targets.set(saw,hit=>{
   const i=stringAt(hit.point);
   return i===null?null:i<0?engine:notes[i];
 });
 function update(now){
   let active=motor.update(now);
   if(progress.value<bites){
     const t=reduced.matches?1:T.MathUtils.smoothstep(now-lastBite,0,175);
     progress.value=bites-1+t;
     active ||= t<1;
   }
   strings.forEach((line,i)=>{
     line.visible=now<litUntil[i]&&now>=litUntil[i]-170;
     if(now<litUntil[i])active=true;
   });
   return active;
 }
 const special=episodes({life,model,camera,play,targets,draw,signal});
 // Convert a ray to a fractional fretboard lane, even outside the strings.
 function lane(ray){
   const {origin:o,direction:d}=ray;
   const t=(1.633-o.x+.039*(o.y-1.6))/(d.x-.039*d.y);
   const y=o.y+d.y*t;
   if(!(t>0&&y>=1.39&&y<=1.835))return null;
   const center=stringPoint(y,2.5).z;
   return 2.5+(o.z+t*d.z-center)/(.0106-.0016*(y-1.44)/.36);
 }
 return {targets,update,special,pluck,lane};
}
