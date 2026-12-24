import * as T from 'three';
const V=T.Vector3,sm=T.MathUtils.smoothstep;
const up=new V(0,1,0);
function pivot(model,mesh,foot){
 const root=new T.Group();
 root.position.copy(foot);
 model.add(root);
 root.attach(mesh);
 return root;
}
function rod(a,b,r,color){
 const m=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),12),new T.MeshLambertMaterial({color}));
 m.position.lerpVectors(a,b,.5);
 m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
 return m;
}
function cigarette(){
 const g=new T.Group();
 g.add(rod(new V(),new V(.027,0,0),.006,0xb47743),
   rod(new V(.027,0,0),new V(.083,0,0),.006,0xf0ded0),
   rod(new V(.083,0,0),new V(.088,0,0),.0063,0xff5216));
 return g;
}
export function chase(model,play,voice,onTheft){
 const rat=model.children.find(o=>o.name.includes('痞子鼠鼠'));
 const fly=model.children.find(o=>o.name.includes('吸烟捕蝇草'));
 const home=new V(1.677,1.045,1.98),root=new V(-.108,.002,2.823);
 const mouse=pivot(model,rat,home),plant=pivot(model,fly,root);
 const gait={value:0},ratRest=rat.matrixWorld.clone();
 rat.material=rat.material.clone();
 rat.material.side=T.DoubleSide;
 rat.material.customProgramCacheKey=()=> 'mouse-stride';
 rat.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{gait,ratRest:{value:ratRest}});
   s.vertexShader='uniform mat4 ratRest;uniform float gait;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 p=(ratRest*vec4(position,1.)).xyz;
     float leg=1.-smoothstep(1.05,1.108,p.y);
     float foot=gait*smoothstep(.0,.008,abs(p.z-1.98))*sign(p.z-1.98);
     vec3 shift=leg*vec3(.029*foot,.014*max(foot,0.),0.);
     transformed+=inverse(mat3(ratRest))*shift;
   `);
 };
 const first=cigarette(),loot=cigarette();
 const lip=new V(-.033,.15,.025),hand=new V(-.035,.085,-.018);
 mouse.add(first);model.add(loot);
 loot.visible=false;
 const stolen={value:false},yawn={value:0};
 const rest=fly.matrixWorld.clone();
 fly.material=fly.material.clone();
 fly.material.side=T.DoubleSide;
 fly.material.customProgramCacheKey=()=> 'flytrap';
 fly.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{stolen,yawn,rest:{value:rest}});
   s.vertexShader='uniform float yawn;uniform mat4 rest; varying vec3 original;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n original=(rest*vec4(position,1.)).xyz;float jaw=smoothstep(.15,.194,original.y)*(1.-smoothstep(-.087,-.062,original.x)); transformed+=inverse(mat3(rest))*vec3(0.,jaw*yawn*.016,(original.z-2.823)*jaw*yawn*.52);');
   s.fragmentShader='uniform bool stolen; varying vec3 original;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(stolen && original.x>-.060 && original.y>.10)discard;');
 };
 const tears=Array.from({length:16},()=>{
   const m=new T.Mesh(new T.SphereGeometry(.009,7,5),new T.MeshBasicMaterial({color:0x7fdcff}));
   m.visible=false;plant.add(m);return m;
 });
 const smoke=Array.from({length:6},()=>{
   const m=new T.Mesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xdddce4,transparent:true,depthWrite:false}));
   m.visible=false;mouse.add(m);return m;
 });
 function reset(){
   yawn.value=0;gait.value=0;mouse.position.copy(home);plant.position.copy(root);
   for(const o of [mouse,plant]){o.rotation.set(0,0,0);o.scale.setScalar(1)}
   first.position.copy(hand);first.rotation.set(0,Math.PI-.38,.28);
   first.visible=true;first.scale.setScalar(1);
   loot.visible=stolen.value=false;
   for(const o of [...tears,...smoke])o.visible=false;
 }
 reset();
 const land=new V(1.01,.009,2.49),theft=new V(.126,.015,2.814);
 const path=new T.CatmullRomCurve3([root,new V(.32,.004,3.27),new V(.91,.004,3.53),new V(.44,.004,3.85),new V(-.29,.004,3.45),new V(.23,.004,3.11),root]);
 function start(){
   reset();
   let cry=false,yeah=false,sniff=false,stopCry;
   return {duration:10.7,frame(t){
     if(t>.53&&!sniff){play('sniff');sniff=true}
     const lift=sm(t,0,.62);
     first.position.lerpVectors(hand,lip,lift);
     first.scale.x=1-sm(t,.56,1.72);
     first.visible=t<1.72;
     for(const [i,m] of smoke.entries()){
       const f=(t+i/6)%1;
       m.visible=t>.55&&t<2.1;
       m.position.copy(lip).add(new V(-.026-.03*f,.13*f,.024*Math.sin(f*7)));
       m.scale.setScalar(.007+.014*f);m.material.opacity=(1-f)*.38;
     }
     const jump=sm(t,1.82,2.82)-sm(t,7.12,8.48);
     const run=sm(t,2.82,4.08)-sm(t,5.56,7.12);
     mouse.position.lerpVectors(home,land,jump).lerp(theft,run);
     if(t<3)mouse.position.y+=.35*4*jump*(1-jump);
     if(t>=7.12&&t<8.48){
       const k=1-jump;
       const ascent=sm(k,0,.81),over=sm(k,.80,1);
       mouse.position.x=land.x+(1.48-land.x)*sm(k,0,.32)+(home.x-1.48)*over;
       mouse.position.z=land.z+(home.z-land.z)*sm(k,0,.64);
       mouse.position.y=.009+1.085*ascent-.049*over+.025*Math.sin(32*k)*Math.sin(ascent*Math.PI);
     }
     const stride=Math.sin(t*29)*Math.sin(Math.PI*run);
     gait.value=stride+Math.sin(32*jump)*Math.sin(Math.PI*jump);
     mouse.position.y+=.022*Math.abs(stride)+.09*Math.sin(Math.PI*sm(t,8.6,9.28));
     mouse.rotation.y=Math.PI*(sm(t,5.18,5.63)-sm(t,8.03,8.53));
     mouse.rotation.z=-.28*(sm(t,7.1,7.5)-sm(t,7.95,8.26))+stride*.19+.35*Math.sin(sm(t,4,5.02)*Math.PI);
     mouse.scale.y=1-.12*Math.abs(stride)-.16*Math.sin(Math.PI*sm(t,1.48,1.87));
     if(t>=4.5){
       if(!stolen.value)onTheft();
       stolen.value=loot.visible=true;
       const take=sm(t,4.5,5.1);
       const paw=hand.clone().applyQuaternion(mouse.quaternion).add(mouse.position);
       paw.y+=.053*sm(t,8.4,8.93);
       loot.position.lerpVectors(new V(-.061,.18,2.823),paw,take);
       loot.rotation.set(0,Math.PI*take+mouse.rotation.y,-.23+.49*take);
       loot.scale.setScalar(1.62-.62*take);
     }
     if(t>=4.83&&!cry){stopCry=play('cry');cry=true}
     const panic=sm(t,4.68,9.08);
     plant.position.copy(path.getPoint(panic));
     const shake=Math.sin(t*28)*Math.sin(Math.PI*panic);
     plant.position.y+=.067*Math.abs(shake);
     plant.rotation.z=shake*.36;
     plant.rotation.y=1.4*Math.sin(panic*Math.PI*6);
     plant.scale.y=1-.17*Math.abs(shake);
     tears.forEach((m,i)=>{
       const f=(t*2.7+(i>>1)/8)%1;
       m.visible=t>=4.7&&t<9.12;
       m.position.set(.036+.065*f,.194+.13*f-.316*f*f,(i%2?1:-1)*(.03+.16*f));
       m.scale.set(1,1.58,1).multiplyScalar(1-.58*f);
     });
     if(t>=8.63&&!yeah){voice();yeah=true}
   },end(){stopCry?.();reset()}};
 }
 function idle(t,p,saw){
   const puff=t%13,inhale=sm(puff,3,3.8)-sm(puff,4.8,5.54);
   first.position.lerpVectors(hand,lip,inhale);
   smoke.forEach((m,i)=>{
     const f=(puff-4-i*.126)/1.33;
     m.visible=f>0&&f<1;
     if(!m.visible)return;
     m.position.copy(lip);m.position.x-=.035+.038*f;m.position.y+=.148*f;
     m.position.z+=.015*Math.sin(f*6);m.scale.setScalar(.006+.015*f);m.material.opacity=.34*(1-f);
   });
   const scare=Math.sin(Math.PI*sm(saw,0,.62));
   mouse.position.y=home.y+.074*scare;
   mouse.rotation.z=.28*scare+.024*Math.sin(t*2.3);
   mouse.rotation.y=(1-sm(p.distanceTo(home),.43,1.5))*.82*Math.tanh((p.z-home.z)*3);
   const guard=1-sm(p.distanceTo(root),.36,1.13);
   const stretch=Math.sin(Math.PI*sm(t%19,13,16))*(1-guard);
   yawn.value=stretch;
   plant.rotation.y=guard*1.04*Math.tanh((p.z-root.z)*12);
   plant.rotation.z=.045*Math.sin(t*2.2)+.22*stretch;
   plant.scale.y=1-.16*guard+.095*stretch;
 }
 return {rat,start,idle};
}
