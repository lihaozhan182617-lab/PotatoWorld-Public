import {personality} from './personality.js';
import {closet as createCloset} from './closet.js';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

export const eyeHeight=1.42;
const V=T.Vector3;
// Swatch centres sampled from the original 526 x 768 paint-window texture.
const colors=[
 '1e1e1e','534542','771d14','957b31','375231','326175','06065c','661c69','746442','242e30','556fa2','0e146c','0b166f','501413',
 '801b11','bcb2b0','b1291b','e6dd52','bdc845','9bb1bf','565790','a8659b','d7c5a1','bfbe7e','afb1ac','7960a2','953f66','ac8f71'
];
const names='炭黑 棕灰 砖红 赭黄 松绿 海蓝 藏蓝 桑紫 栗棕 墨青 雾蓝 靛蓝 深蓝 酒红 暗红 珍珠灰 番茄红 柠檬黄 青柠 天蓝 蓝紫 兰粉 奶油 杏绿 浅灰 薰衣草 莓红 奶茶'.split(' ');

export function setupMirror({camera,life,model,avatar,scene,signal,draw}){
 const blank=model.getObjectByName('画图窗口镜_·_空白画布镜面');
 const frame=blank.parent;
 const bounds=new T.Box3().setFromObject(blank);
 const size=bounds.getSize(new V());
 const glass=new Reflector(new T.PlaneGeometry(size.z,size.y),{
   color:0xbcbcbc,textureWidth:960,textureHeight:600,multisample:0,clipBias:.0001
 });
 glass.name='画布 · 实时镜面';
 glass.rotation.y=Math.PI/2;
 bounds.getCenter(glass.position);
 glass.position.x+=.0003;
 blank.visible=false;
 scene.add(glass);
 const reflected=glass.getReflectionCamera(camera);
 reflected.layers.set(0);
 reflected.layers.enable(1);

 const potato=avatar.children[0];
 potato.layers.set(1);
 potato.name='小土豆';
 const geometry=potato.geometry;
 geometry.computeBoundingBox();
 const scale=.18/geometry.boundingBox.getSize(new V()).y;
 potato.scale.setScalar(scale);
 potato.material.dispose();
 const paint={value:new T.Color()},amount={value:0},step={value:0};
 const behavior=personality(model,life), gaze={value:new T.Vector4()}, motion={value:new T.Vector4()};
 const blink={value:0},flutter={value:0},cheer={value:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const gesture={value:0},faceMode={value:0};
 let reaction=-Infinity;
 const expression={value:0},coat={value:0},form={value:0},angry={value:0};
 const mat=potato.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{gaze,motion,paint,amount,stepPhase:step,expression,coat,form,angry,blink,flutter,cheer,gesture,faceMode});
   s.vertexShader='uniform vec4 gaze,motion;varying vec3 bodyPos;uniform float angry,expression;uniform float stepPhase,blink,flutter,cheer,gesture,faceMode;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     bodyPos=position;
     float foot=1.-smoothstep(-.47,-.31,position.y);
     float swing=stepPhase*sign(position.z);
     transformed.x+=foot*swing*.065;
     transformed.y+=foot*max(swing,0.)*.035;
     float arm=smoothstep(.318,.425,abs(position.z))*(1.-smoothstep(-.04,.075,position.y));
     transformed.x-=swing*.058*arm;
     transformed.y+=(.036*flutter+.145*cheer)*arm;
     transformed.z+=sign(position.z)*arm*(.018*flutter+.036*cheer);
     transformed.x+=arm*(motion.y*.125-motion.x*.13)-foot*motion.x*.075;
     transformed.y+=arm*(motion.y*.075+gaze.z*.14+motion.z*.08)+foot*motion.x*.045;
     transformed.z-=sign(position.z)*arm*motion.y*.06;
     float paw=arm*step(0.,position.z);
     transformed.y+=gesture*.29*paw;
     transformed.x+=gesture*.09*paw;
     // Front is local +X. Compress the eye patches and lift the brows.
     float face=smoothstep(.14,.23,position.x);
     float eye=face*(1.-smoothstep(.055,.096,abs(position.y-.204)))*
       (1.-smoothstep(.062,.098,abs(abs(position.z)-.16)));
     transformed.y-=(position.y-.204)*blink*eye*.92;
     transformed.y-=(position.y-.204)*eye*faceMode*step(0.,position.z)*.91;
     transformed.y+=faceMode*face*.043*smoothstep(-.1,.12,position.z)*(1.-smoothstep(.018,.068,abs(position.y-.07)));
     float lips=face*(1.-smoothstep(.145,.19,abs(position.z)))*(1.-smoothstep(.039,.075,abs(position.y-.066)));
     transformed.zy+=eye*gaze.xy*.019;
     transformed.z-=position.z*lips*(gaze.z*.43+gaze.w*.48);
     transformed.y+=lips*((position.y-.066)*(gaze.z*.8+gaze.w*.37)+motion.w*.014*abs(position.z)*6.);
     if(expression==1.){transformed.z-=position.z*lips*.52;transformed.y+=(position.y-.069)*.6*lips;}
     if(expression==2.)transformed.y+=position.z*.24*lips;
     if(expression==3.)transformed.y-=(position.y-.067)*.85*lips;
     float brow=face*smoothstep(.27,.31,position.y)*(1.-smoothstep(.35,.405,position.y));
     transformed.y+=brow*(cheer*.027-blink*.008+angry*(abs(position.z)-.16)*.53);
     transformed.y+=face*cheer*.02*smoothstep(.045,.125,abs(position.z))*
       (1.-smoothstep(.016,.06,abs(position.y-.07)));

   `);
   s.uniforms.rimTint=life.lighting.rimTint;
   s.fragmentShader='uniform vec3 rimTint;varying vec3 bodyPos;uniform float coat,form;uniform vec3 paint;uniform float amount;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 raw=diffuseColor.rgb;
     float skin=smoothstep(.04,.23,raw.r)*smoothstep(.01,.13,raw.r-raw.b);
     vec3 dyed=paint*clamp(raw.r/.64,.36,1.28);
     vec3 base=mix(raw,dyed,skin*amount);
     vec3 p=bodyPos;
     if(form==1.)base=mix(base,vec3(.22,.063,.012)*raw.r,skin);
     if(form==2.)base=mix(base,vec3(1.,.52,.042),skin);
     if(form==3.)base=mix(base,vec3(.37,.45,.58)*(.5+raw.r),skin);
     if(form==4.)base=floor(base*3.+.35)/3.+.03;
     if(form==5.)base=mix(base,vec3(.56,.95,.94),skin);
     if(coat>0.&&p.y<-.027&&p.y>-.337&&abs(p.z)<.402){
       vec3 navy=vec3(.024,.048,.12),white=vec3(.94,.88,.72),scarlet=vec3(.81,.055,.046);
       float z=abs(p.z);
       bool front=p.x>.15;
       bool collar=front&&z<(p.y+.225)*1.1;
       if(coat==1.){base=navy;if(collar||p.y<-.29)base=white;if(front&&z<.044&&p.y>-.26)base=scarlet;}
       if(coat==2.){base=vec3(.025,.028,.042);if(collar)base=white;if(front&&z<.029&&p.y>-.23)base=scarlet;}
       if(coat==3.){base=vec3(.085,.44,.37);if(front&&abs(z-.092)<.009&&p.y>-.21)base=white;if(p.y<-.287)base*=.54;}
       if(coat==4.){base=mod(floor(p.y*34.),2.)==0.?scarlet:navy;if(front&&z<.046)base=vec3(.95,.55,.1);}
       if(coat==5.){base=sin(p.z*74.)>0.?vec3(.52,.69,.97):white;if(p.y>-.065)base=navy;}
       base*=clamp(.59+raw.r,.64,1.08);
     }
     diffuseColor.rgb=base;
   `).replace('#include <opaque_fragment>',`
     float rim=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.35);
     float up=inverseTransformDirection(normal,viewMatrix).y;
     outgoingLight+=diffuseColor.rgb*(.072+.22*rimTint)+rimTint*rim*(.52+.46*up);
     #include <opaque_fragment>
   `);
 };
 scene.add(avatar);
 const chip=new T.Mesh(new T.PlaneGeometry(.062,.050),new T.MeshBasicMaterial({toneMapped:false}));
 chip.name='调色板 · 当前颜色';
 chip.position.set(-1.711,.899,3.268);
 chip.rotation.y=Math.PI/2;chip.visible=false;
 scene.add(chip);
 const key='room33-potato-color';
 let selected=-1;
 function apply(index){
   selected=index;
   chip.visible=index>=0;
   amount.value=chip.visible?1:0;
   if(chip.visible){
     paint.value.set('#'+colors[index]);
     chip.material.color.copy(paint.value);
   }
 }
 try{
   const saved=localStorage.getItem(key);
   if(saved!==null&&colors[Number(saved)])apply(Number(saved));
 }catch{}
 const choices=[...names,'原色'].map((name,i)=>({
   book:{title:i===colors.length?'土豆 · 恢复原色':'土豆换色 · '+name},
   activate(){
     const index=i===colors.length?-1:i;
     life.earn("paint");apply(index);reaction=performance.now();
     try{localStorage.setItem(key,String(index))}catch{}
     draw();
   }
 }));
 const closet=createCloset({life,potato,scene,signal,draw,resetColor(){
   apply(-1);try{localStorage.setItem(key,'-1')}catch{}
 }});
 function select({point}){
   // World space hit on the plane stays aligned at oblique viewing angles.
   const x=(3.38-point.z)*526/.72,y=(1.898-point.y)*768/1.05;
   const tool=closet.select(x,y);if(tool)return tool;
   if(x>=51&&x<109&&y>=710&&y<764)return choices.at(-1);
   const col=Math.round((x-122)/28.46),row=Math.round((y-725)/24);
   if(col<0||col>=14||row<0||row>1)return null;
   return choices[row*14+col];
 }
 const direction=new V(),previous=new V();
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 let stride=0,last=0,lean=0,bank=0,idleTimer;
 const velocity=new V();
 const smooth=T.MathUtils.smoothstep;
 const hands=new T.Group(),skin=new T.MeshLambertMaterial();
 scene.add(hands);
 for(const sign of [-1,1]){
   const paw=new T.Mesh(new T.CapsuleGeometry(.013,.052,5,12),skin);
   paw.layers.set(2);paw.rotation.set(-.8,0,-sign*.44);
   hands.add(paw);
 }
 const star=new T.Shape();
 for(let i=0;i<=10;i++){
   const a=i*Math.PI/5,r=i%2?.44:1;
   star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
 }
 const orb=new T.IcosahedronGeometry(1,1),cube=new T.BoxGeometry(1.5,1.5,1.5);
 const starMesh=new T.ShapeGeometry(star);
 const foam=new T.InstancedMesh(orb,new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}),18);
 const tint=new T.Color();
 const swatches={樱花:[0xff99ba,0xffdce4],像素:[0x39d6e3,0xa6fc78,0xf1bb4a],彩虹:[0xff405a,0xff9339,0xffe662,0x4cff86,0x44b9ff,0x935bff],星星:[0xffdc54,0xfffabb],气泡:[0xaaffea,0x91e8fd],火焰:[0xff4613,0xff9d26,0xffec6a],速度线:[0xf7fff5]};
 signal.addEventListener('abort',()=>{foam.dispose();for(const g of [orb,cube,starMesh])if(g!==foam.geometry)g.dispose()},{once:true});
 foam.frustumCulled=false;scene.add(foam);
 const drop=new T.Object3D(),trail=Array.from({length:18},()=>({p:new V(),at:-Infinity}));
 let next=0,spawn=0;
 let nearMirror=false;
 function sync(camera,playing,now,walk,tier){
   camera.layers.enable(2);
   foam.visible=hands.visible=false;
   if(!walk)camera.layers.disable(1);
   clearTimeout(idleTimer);
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const distance=camera.position.distanceTo(glass.position);
   glass.visible=camera.position.x>glass.position.x&&frustum.intersectsBox(bounds);
   if(glass.visible){
     nearMirror=distance<(nearMirror?2.35:2.1);
     const width=(nearMirror?[640,800,960]:[320,448,576])[tier];
     glass.getRenderTarget().setSize(width,width*5/8);
   }
   playing ||= closet.open;
   avatar.visible=playing;
   life.lighting.foot.y=-8;
   if(!playing){last=0;return}
   const p=walk?walk.body:camera.position;
   if(life.orange){paint.value.set(0xff7621);amount.value=1}
   else apply(selected);
   camera.getWorldDirection(direction);
   const pitch=Math.asin(direction.y);
   direction.y=0;direction.normalize();
   const dt=(now-last)/1000;
   velocity.subVectors(p,previous);
   const moving=dt>0&&dt<.3&&velocity.length()<.22;
   if(moving)velocity.divideScalar(dt);else velocity.setScalar(0);
   previous.copy(p);last=now;
   const flight=Math.min(1,velocity.length()/1.38);
   const ease=moving?1-Math.exp(-dt*10):1;
   bank+=((velocity.z*direction.x-velocity.x*direction.z)*.24-bank)*ease;
   lean+=((pitch*.32-velocity.dot(direction)*.18)-lean)*ease;
   const t=now*.001,cycle=t%10.4;
   const s=closet.state;
   closet.update(t);
   const dance=s.pose==='跳舞'?Math.sin(t*6):life.listening?.56*Math.sin(t*8):0;
   const startle=reduced.matches?0:Math.sin(Math.PI*smooth((now-life.times.saw||0)/1000,0,.48));
   const rhythm=reduced.matches?0:Math.sin(Math.PI*smooth((now-life.times.string||0)/1000,0,.38));
   const sizeFactor=s.size==='迷你'?.72:s.size==='放大'?1.21:1;
   const width=s.shape==='圆滚滚'?1.19:s.shape==='细长'?.83:s.shape==='扁扁'?1.26:1;
   const height=s.shape==='扁扁'?.71:s.shape==='细长'?1.18:1;
   coat.value=['无','水手服','西装','卫衣','武士服','睡衣'].indexOf(s.coat);
   form.value=['原样','烤土豆','黄金','机械','马赛克','幽灵'].indexOf(s.form);
   if(s.form==='薯条')coat.value=4;
   expression.value=['微笑','惊讶','坏笑','面瘫'].indexOf(s.face);
   angry.value=Number(s.face==='生气');
   const ghost=s.form==='幽灵';
   if(mat.transparent!==ghost){mat.transparent=ghost;mat.opacity=ghost?.56:1;mat.depthWrite=!ghost;mat.needsUpdate=true}
   const wink=at=>1-smooth(Math.abs(cycle-at),.022,.121);
   const age=(now-reaction)/1000;
   const joy=reduced.matches?0:Math.sin(Math.PI*smooth(age,0,.64));
   const wave=reduced.matches?0:Math.sin(t*2.52);
   stride+=moving?flight*dt*10:0;
   blink.value=reduced.matches?0:Math.max(wink(1.7),wink(5.42),wink(5.74),wink(9.1));
   if(s.face==='面瘫')blink.value=.67;
   if(s.eye==='眯眯眼')blink.value=.94;
   flutter.value=reduced.matches?0:Math.sin(t*3.7+.45);
   const ageOf=id=>(now-(life.times[id]??-Infinity))/1000;
   const waving=Math.sin(Math.PI*smooth(ageOf('wave'),0,1.55));
   gesture.value=waving*(.87+.25*Math.sin(t*17));
   faceMode.value=Math.sin(Math.PI*smooth(ageOf('face'),0,1.26));
   if(s.pose==='挥手')gesture.value=.88+.24*Math.sin(t*11);
   if(s.face==='眨眼')faceMode.value=1;
   cheer.value=joy+faceMode.value*.84+(s.face==='大笑'?1:0)+.58*Math.abs(dance);
   const close=glass.visible&&Math.abs(p.x-glass.position.x)<1.32&&Math.abs(p.z-glass.position.z)<size.z*.5+.14&&Math.abs(p.y-glass.position.y)<size.y*.5+.14;
   const a=behavior(now,dt,p,direction,flight,!!walk?.landed,close,closet.open);
   const k=reduced.matches?0:1;
   gaze.value.set(a.look,a.up,a.yawn,a.sip).multiplyScalar(k);
   motion.value.set(a.rush,a.dress,a.brake,a.bite).multiplyScalar(k);
   blink.value=Math.max(blink.value,k*Math.max(a.yawn,.83*a.bite,.55*a.sip));
   cheer.value+=k*a.bite*.55;
   gesture.value=Math.max(gesture.value,k*a.hello*(.83+.21*Math.sin(t*15)));
   if(walk&&!walk.third){
     const reach=Math.sin(Math.PI*smooth(ageOf('reach'),0,.42));
     const lower=smooth(-pitch,.35,1.16);
     const taste=k*Math.max(a.bite,a.sip);
     hands.visible=lower+reach+gesture.value+taste>.001;
     if(hands.visible){
       skin.color.set(0xc08852);skin.color.lerp(paint.value,amount.value);
       hands.position.copy(camera.position);hands.quaternion.copy(camera.quaternion);
       const h=.102*Math.tan(camera.fov*Math.PI/360);
       hands.children.forEach((paw,i)=>{
         const amountUp=i?Math.max(gesture.value,reach,taste*.92):taste*.55;
         paw.position.set((i?1:-1)*h*camera.aspect*(.56-.31*amountUp),-h-.044+.051*lower+.074*amountUp,-.096-.022*amountUp);
       });
     }
   }
   const style=life.bubbles?'气泡':s.trail;
   if(walk&&style!=='无'){
     const palette=swatches[style];
     foam.geometry=style==='像素'?cube:style==='星星'?starMesh:orb;
     foam.material.opacity=style==='气泡'?.46:.82;
     if(flight>.1&&now>spawn){
       const b=trail[next++%trail.length];spawn=now+56;b.at=now;
       b.p.copy(p).addScaledVector(direction,walk.third?-.10:.19);
       b.p.x+=direction.z*(next%2?1:-1)*.106;b.p.z-=direction.x*(next%2?1:-1)*.106;
       b.p.y-=.086;
     }
     foam.visible=true;
     trail.forEach((b,i)=>{
       const u=Math.min(1,(now-b.at)/1070);
       drop.position.copy(b.p);drop.position.y+=u*(style==='樱花'?-.15:.165);
       drop.quaternion.copy(camera.quaternion);
       drop.rotateZ(i*1.67+u*3);
       foam.setColorAt(i,tint.set(palette[i%palette.length]));
       drop.scale.setScalar((.007+.006*(i%3))*Math.sin(u*Math.PI));
       if(style==='樱花')drop.scale.y*=.46;
       if(style==='速度线')drop.scale.multiply(new V(.14,.14,3.4));
       if(style==='火焰')drop.scale.multiply(new V(.83,1.69,.84));
       drop.updateMatrix();foam.setMatrixAt(i,drop.matrix);
     });
     foam.instanceMatrix.needsUpdate=foam.instanceColor.needsUpdate=true;
   }
   step.value=reduced.matches?0:flight*Math.sin(stride)+.31*Math.sin(t*3.2);
   potato.position.copy(p).addScaledVector(direction,walk?.landed?0:-.062);
   potato.position.y=p.y-.035+(walk?.landed?0:wave*.010)+joy*.033;
   potato.position.y+=.038*startle+.016*Math.abs(dance)+(s.pose==='蹦跳'?.045*Math.abs(Math.sin(t*4)):0);
   if(walk?.landed)potato.position.y+=.09*(sizeFactor*height-1);
   potato.position.y=Math.max(.091*sizeFactor*height,potato.position.y);
   const yaw=Math.atan2(-direction.z,direction.x);
   potato.rotation.set(reduced.matches?0:bank+faceMode.value*.32+.065*Math.sin(t*1.98)+joy*.14,
     yaw+.057*wave,reduced.matches?0:lean+.052*Math.sin(t*2.52+.9),'YXZ');
   potato.rotation.x+=startle*.22+rhythm*.13+dance*.24+(s.pose==='歪头'?.29:0);
   if(s.pose==='转圈')potato.rotation.y+=t*2;
   potato.rotation.y+=k*(a.turn+a.dress*.18*Math.sin(t*9));
   potato.rotation.z+=k*(.21*a.brake-.17*a.rush-.19*a.dress+.14*a.yawn+.13*a.sip+.08*a.bite*Math.sin(t*17));
   const breath=1+.022*wave-.048*joy+k*(.05*a.yawn-.13*a.land-.045*a.brake);
   potato.position.y-=k*.011*sizeFactor*height*a.land;
   potato.scale.set(scale*width/Math.sqrt(breath),scale*height*breath,scale*width/Math.sqrt(breath));

   potato.scale.multiplyScalar(sizeFactor);
   life.lighting.foot.set(potato.position.x,potato.position.y-.09*height*sizeFactor,potato.position.z,width*sizeFactor);
   // Only wake the on-demand renderer if the avatar overlaps the mirror.
   const d=p.x-glass.position.x;
   const f=d/(d+potato.position.x-glass.position.x);
   const z=T.MathUtils.lerp(p.z,potato.position.z,f);
   if(!document.hidden&&!reduced.matches&&glass.visible&&Math.abs(z-glass.position.z)<size.z/2+.07&&
      Math.abs(p.y-glass.position.y)<size.y/2+.115){
     if(waving>.1)life.earn("wave");
     idleTimer=setTimeout(draw,42);
   }
 }
 signal.addEventListener('abort',()=>{clearTimeout(idleTimer);glass.dispose()},{once:true});
 return {frame,select,sync,closet};
}
