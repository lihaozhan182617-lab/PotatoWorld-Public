import * as T from 'three';
const V=T.Vector3, smooth=T.MathUtils.smoothstep;

// room33: the face, tongue, rim and baked coffee share one textured mesh.
export function drinks(model,play){
 const cup=model.children.find(o=>o.name.includes('巨舌茶杯'));
 const center=new V(.573,.849,.600);
 const tongue={value:0},eyes={value:new T.Vector2()};
 const mat=cup.material.clone();
 cup.material=mat;
 mat.customProgramCacheKey=()=> 'animated-cup';
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{tongue,eyes});
   s.vertexShader='varying vec3 cupPos;uniform float tongue;uniform vec2 eyes;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    cupPos=(modelMatrix*vec4(position,1.)).xyz;
    vec3 p=cupPos;
    float tip=smoothstep(.654,.674,p.z)*(1.-smoothstep(.790,.80,p.y));
    float iris=(1.-smoothstep(.004,.012,length((p.xy-vec2(.560,.828))*vec2(.82,1.8))))+
               (1.-smoothstep(.004,.012,length((p.xy-vec2(.594,.83))*vec2(.82,1.8))));
    iris*=smoothstep(.622,.635,p.z);
    vec3 offset=vec3(.008,.005,.009)*tip*tongue+vec3(eyes,0.)*iris;
    transformed+=inverse(mat3(modelMatrix))*offset;
   `);
   s.fragmentShader='varying vec3 cupPos;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(cupPos.y>.798 && cupPos.y<.847 && distance(cupPos.xz,vec2(.573,.600))<.037) discard;
   `);
 };
 const bowl=new T.Mesh(new T.LatheGeometry([[0,.799],[.027,.799],[.0374,.844]].map(p=>new T.Vector2(...p)),48),new T.MeshLambertMaterial({color:0xe2cdbc,side:T.DoubleSide}));
 bowl.position.set(center.x,0,center.z);
 const liquid=new T.Mesh(new T.CylinderGeometry(1,1,.002,56),new T.MeshPhongMaterial({shininess:45}));
 const stream=new T.Mesh(new T.CylinderGeometry(.0026,.0037,1,12),new T.MeshPhongMaterial({shininess:55,transparent:true,opacity:.91}));
 const bubbles=Array.from({length:8},()=>{
   const drop=new T.Mesh(new T.SphereGeometry(.0018,7,5),stream.material);
   drop.visible=false;model.add(drop);return drop;
 });
 const ring=new T.Mesh(new T.RingGeometry(.92,1,36),new T.MeshBasicMaterial({color:0xfff8da,transparent:true,side:T.DoubleSide}));
 ring.rotation.x=-Math.PI/2;
 model.add(bowl,liquid,stream,ring);
 liquid.visible=stream.visible=ring.visible=false;
 const birds=['可乐','芬达','雪碧'].map((name,i)=>{
   const mesh=model.children.find(m=>m.name.includes('汽水鸡')&&m.name.includes(name));
   return {mesh,name,color:[0x6e2614,0xff961f,0x9ddb83][i],rest:mesh.position.clone(),q:mesh.quaternion.clone(),
     tip:[new V(.063,.104,-.002),new V(.008,.073,.051),new V(-.0175,.0323,-.021)][i]};
 });
 const capacity=3;
 let servings=0,flavor='';
 function fill(n){
   const h=.800+n/capacity*.04;
   const r=.0278+n/capacity*.0095;
   liquid.position.set(center.x,h,center.z);
   liquid.scale.set(r,1,r);
   liquid.visible=n>.001;
   ring.position.set(center.x,h+.0015,center.z);
 }
 function pour(b){
   liquid.material.color.set(b.color);
   stream.material.color.set(b.color).multiplyScalar(1.6);
   const axis=new V(-b.tip.z,0,b.tip.x).normalize();
   const tilt=new T.Quaternion().setFromAxisAngle(axis,-1.32);
   // Turn the two smaller birds sideways so their beaks stay visible.
   const turn=b.name==='芬达'?-.99:b.name==='雪碧'?-1.36:0;
   tilt.premultiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),turn));
   const end=center.clone().add(new V(0,.078,0)).sub(b.tip.clone().applyQuaternion(tilt));
   let sounded=false;
   return {bird:b.name,duration:4.25,frame(t){
     const u=smooth(t,0,1.18)-smooth(t,3.04,4.25),a=smooth(t,.77,1.35)-smooth(t,2.81,3.37);
     const q=new T.Quaternion().identity().slerp(tilt,a);
     b.mesh.position.lerpVectors(b.rest,end,u);
     b.mesh.position.y+=Math.sin(Math.PI*u)*.125;
     b.mesh.position.z+=Math.sin(Math.PI*u)*(b.name==='芬达'?.45:.065);
     b.mesh.quaternion.copy(q).multiply(b.q);
     if(t>=1.32&&!sounded){play('pour');sounded=true}
     const n=capacity*smooth(t,1.33,2.79);
     fill(n);
     stream.visible=ring.visible=t>=1.32&&t<2.8;
     const tip=b.tip.clone().applyQuaternion(q).add(b.mesh.position);
     const v=tip.clone().sub(liquid.position);
     stream.position.lerpVectors(tip,liquid.position,.5);
     stream.quaternion.setFromUnitVectors(new V(0,1,0),v.clone().normalize());
     stream.scale.y=v.length();
     stream.scale.x=stream.scale.z=(b.name==='雪碧'?.62:1)+.07*Math.sin(t*55);
     bubbles.forEach((drop,i)=>{
       const f=(t*4+i/8)%1;
       drop.visible=stream.visible;
       drop.position.copy(liquid.position).add(new V(Math.cos(i*2.4)*.018*f,.042*f*(1-f),Math.sin(i*2.4)*.018*f));
     });
     ring.scale.setScalar(.004+(t*2.8%1)*.018);
     ring.material.opacity=.7*(1-t*2.8%1);
     tongue.value=Math.sin(smooth(t,2.8,3.62)*Math.PI*2);
   },end(){
     b.mesh.position.copy(b.rest);b.mesh.quaternion.copy(b.q);
     bubbles.forEach(drop=>drop.visible=false);
     tongue.value=0;stream.visible=ring.visible=false;
     servings=capacity;flavor=b.name;fill(servings);
   }};
 }
 function sip(){
   let sounded=false;
   return {duration:.76,frame(t){
     if(!sounded){play('gulp');sounded=true}
     const u=smooth(t,0,.74);
     eyes.value.set(.0045*Math.sin(u*Math.PI*2),.0016*(1-Math.cos(u*Math.PI*2)));
     fill(servings-u);
   },end(){eyes.value.set(0,0);fill(--servings)}};
 }
 function idle(t,p,pulse){
   eyes.value.set(.0033*Math.tanh((p.x-center.x)*2),.0016*Math.tanh(p.y-center.y));
   birds.forEach(({mesh,q,tip},i)=>{
     const u=(t+i*5.3)%(14+i);
     const peck=Math.sin(Math.PI*smooth(u,1,2.25));
     const groom=Math.sin(Math.PI*smooth(u,7,10));
     mesh.quaternion.copy(q);
     mesh.rotateOnWorldAxis(new V(-tip.z,0,tip.x).normalize(),-.32*peck-.13*groom-.23*pulse+.022*Math.sin(t*3+i));
     mesh.rotateOnWorldAxis(new V(0,1,0),.64*groom+.23*Math.sin(Math.PI*smooth(u,4,6)));
   });
 }
 return {idle,birds,capacity,cupParts:[cup,bowl,liquid],pour,sip,get count(){return servings},get name(){return flavor}};
}
