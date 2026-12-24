import {inkHero,crownGeometry} from './art.js'
import {addFixtures,plant} from './site.js'
import {rebuild} from './structure.js'
import * as T from './vendor/three.module.min.js'
import {vec,rand,surface} from './break.js'
export async function campus(scene,w){
 const {pal,entries,trees,zones}=await (await fetch('campus.json')).json()
 const colors={}
 for(let [k,c] of Object.entries(pal)){
  let col=new T.Color(...c)
  if('玻窗'.includes(k))col.set(k=='玻'?0x529fc2:0x386185)
  if(k=='水')col.set(0x4ebfc5)
  colors[k.charCodeAt(0)]=col.toArray().map(v=>Math.round(v*255))
 }
 const original=new URLSearchParams(location.search).get('qa')==='original'
 const batch=[]
 const load=async zone=>{
  const response=await fetch(zone.file)
  if(!response.ok)throw Error(zone.file)
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  const data=new Int16Array(await new Response(stream).arrayBuffer())
  if(data.length!==(zone.end-zone.start)*4)throw Error(zone.file+' incomplete')
  return data
 }
 let next=load(zones[0])
 for(const [i,zone] of zones.entries()){
  const bin=await next
  next=zones[i+1]?load(zones[i+1]):null
  document.getElementById('load').textContent='正在布置校园　'+(i+1)+' / '+zones.length
  for(const id of zone.ids){
  const entry=entries[id]
  let [start,end,g,parts]=entry;start-=zone.start;end-=zone.start
  let geo=new T.BufferGeometry(),p=new Float32Array((end-start)*3),c=new Uint8Array(p.length)
  for(let i=start,j=0;i<end;i++,j+=3){
   let k=i*4;p[j]=bin[k]/32;p[j+1]=bin[k+1]/32;p[j+2]=bin[k+2]/32;c.set(colors[bin[k+3]&65535]||[190,155,119],j)
  }
  let plan
  if(!original&&parts.length&&parts.every(a=>a[2]==='内')&&new T.Box3().setFromArray(p).max.y<0)continue
  if(!original)({p,c,parts,plan}=rebuild(id,g,parts,p,c))
  let a=new T.BufferAttribute(p,3);geo.setAttribute('position',a);geo.setAttribute('color',new T.BufferAttribute(c,3,true));geo.computeVertexNormals();geo.computeBoundingSphere()
  if(parts.length){
   a.setUsage(T.DynamicDrawUsage)
   let cells=parts.map(([first,end,mat,block])=>({first,end,mat,block,box:new T.Box3().setFromArray(p.subarray(first*3,end*3))}))
   let b=w.add(geo,cells,g);b.plan=plan;b.id=id;batch.push(b)
   let simple,indices=[],A=vec(),B=vec(),C=vec()
   let outer=parts.find(o=>o[2]==='内')?.[0]??a.count;for(let j=0;j<outer;j+=3){
    A.fromBufferAttribute(a,j);B.fromBufferAttribute(a,j+1);C.fromBufferAttribute(a,j+2)
    if(B.sub(A).cross(C.sub(A)).lengthSq()>3 && colors[bin[(start+j)*4+3]&65535] && !"内骨芯暗".includes(String.fromCharCode(bin[(start+j)*4+3]&65535)))indices.push(j,j+1,j+2)
   }
   simple=new T.BufferGeometry()
   for(let [key,val] of Object.entries(geo.attributes))simple.setAttribute(key,val)
   simple.setIndex(indices);b.outer=outer
   simple.boundingSphere=geo.boundingSphere.clone();simple.boundingSphere.radius+=70;geo.boundingSphere.radius+=70;let proxy=new T.Mesh(simple,surface)
   ;scene.add(proxy);b.proxy=proxy
  }else{
   if(!original&&[2,4,8].includes(g))addFixtures(w,geo)
   let m=new T.Mesh(geo,surface);m.receiveShadow=true;scene.add(m)}
 }
 }
 const tr=new T.InstancedMesh(crownGeometry(),new T.MeshLambertMaterial({flatShading:true}),trees.length),post=new T.InstancedMesh(new T.CylinderGeometry(.18,.29,1,6),new T.MeshLambertMaterial({color:0x785746}),trees.length)
 tr.castShadow=post.castShadow=true;tr.receiveShadow=true
 if(!original)w.trees=plant(w,trees,tr,post)
 else{
 let d=new T.Object3D()
 trees.forEach(([x,z,h],i)=>{
  d.position.set(x,2*h,z);d.scale.setScalar(h);d.updateMatrix();post.setMatrixAt(i,d.matrix)
  d.position.y=5*h;d.scale.set(3*h,4*h,3*h);d.updateMatrix();tr.setMatrixAt(i,d.matrix);tr.setColorAt(i,new T.Color().setHSL(rand(.205,.33),.5,rand(.31,.55)))
 })
 }
 for(let m of [tr,post]){m.material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
if(distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz)<14.)gl_Position=vec4(2.,2.,2.,1.);`)}}
 scene.add(tr,post)
 return (pos,q)=>{for(let b of batch){let near=b.bounds.distanceToPoint(pos)<[105,185,330][q];b.mesh.castShadow=q>0&&b.bounds.distanceToPoint(pos)<135;b.mesh.receiveShadow=true;b.mesh.visible=near;b.mesh.geometry.setDrawRange(0,b.dead?Infinity:b.outer);b.proxy.visible=!near}}
}
export async function potato(scene){
 let raw=await(await fetch('potato.glb')).arrayBuffer(),n=new DataView(raw).getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,n))),g=new T.BufferGeometry()
 for(let [i,a] of j.accessors.entries()){
  let offset=28+n+j.bufferViews[a.bufferView].byteOffset
  if(i===3)g.setIndex(new T.BufferAttribute(new Uint32Array(raw,offset,a.count),1))
  else g.setAttribute(['position','normal','color'][i],new T.BufferAttribute(new Float32Array(raw,offset,a.count*3),3))
 }
 let root=new T.Group(),pivot=new T.Group(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),obj=new T.Mesh(g,mat)
 scene.add(root);root.add(pivot);pivot.add(obj)
 let motion={value:new T.Vector4()},act={value:new T.Vector4()}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{motion,act})
  s.vertexShader='uniform vec4 motion,act;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float foot=1.-smoothstep(-.47,-.31,position.y);
   float side=sign(position.z),swing=side*motion.x;
   float arm=smoothstep(.318,.425,abs(position.z))*(1.-smoothstep(-.04,.075,position.y));
   float punch=position.z>0.?act.x:act.y;
   float kick=foot*step(position.z,0.)*act.z;
   transformed.x+=foot*swing*.116+arm*(-swing*.102+punch*.52+motion.y*.52+motion.z*.28)+kick*.68;
   transformed.y+=foot*max(swing,0.)*.074+arm*(punch*.23+motion.y*.33+motion.z*.29)+kick*.35;
   transformed.z+=side*arm*(.045*act.w-.09*punch);
   float eye=smoothstep(.14,.23,position.x)*(1.-smoothstep(.055,.096,abs(position.y-.204)));
   transformed.y-=(position.y-.204)*motion.w*eye*.93;
  `)
 }
 // Local +X is the front. Toy launcher, scarf and boxing mitts
 function part(group,geo,color,x,y,z){
  let o=new T.Mesh(geo,new T.MeshLambertMaterial({color}));o.position.set(x,y,z);group.add(o);return o
 }
 let gun=new T.Group();pivot.add(gun);gun.position.set(.06,.11,.42)
 for(let [x,r,l,col] of [[0,.121,.86,0x236682],[.4,.158,.135,0xff9431],[.47,.115,.02,0x302942],[-.385,.14,.14,0xef4e39],[.24,.126,.054,0xffd743],[-.2,.126,.05,0xffd743]]){
  part(gun,new T.CylinderGeometry(r,r,l,20),col,x,0,0).rotation.z=-Math.PI/2
 }
 part(gun,new T.BoxGeometry(.1,.21,.09),0x312941,.1,-.17,0)
 let scarf=part(pivot,new T.TorusGeometry(.337,.039,8,38),0xf83e33,0,-.085,0);scarf.rotation.x=Math.PI/2;scarf.scale.y=1.03
 const hands=[-1,1].map(u=>part(pivot,new T.SphereGeometry(.109,14,10),0xe73c28,0,-.21,u*.4))
 let strip=new T.Group();pivot.add(strip);strip.position.set(-.31,-.066,0)
 let cape=new T.Shape();cape.moveTo(-.14,0);cape.lineTo(.14,0);cape.lineTo(.28,-.42);cape.lineTo(.07,-.38);cape.lineTo(-.15,-.46);cape.lineTo(-.27,-.39);cape.closePath()
 let cloth=part(strip,new T.ExtrudeGeometry(cape,{depth:.014,bevelEnabled:false}),0xed342f,0,0,0);cloth.rotation.y=-Math.PI/2
 let star=new T.Shape()
 for(let i=0;i<10;i++){let x=Math.sin(i*Math.PI/5)*(i%2?.055:.126),y=Math.cos(i*Math.PI/5)*(i%2?.055:.126);if(i)star.lineTo(x,y);else star.moveTo(x,y)}
 star.closePath()
 part(strip,new T.ExtrudeGeometry(star,{depth:.012,bevelEnabled:false}),0xffd62e,-.022,-.21,0).rotation.y=-Math.PI/2
 inkHero(obj,mat)
 return {root,pivot,gun,hands,pose(t,walk,fly,weapon,left,right,kick,charge,recoil,tilt){
  motion.value.set(walk,fly,+weapon,Math.pow(Math.max(0,Math.cos(t*2.4)),100))
  act.value.set(left,right,kick,charge)
  pivot.rotation.z=charge*.34+recoil*.17-kick*-.19-tilt
  pivot.rotation.y=(left-right)*.19-charge*.18
  pivot.scale.y=1+.019*Math.sin(t*3.5)+.024*Math.abs(walk)-.095*charge
  gun.visible=weapon;gun.position.x=.06-recoil*.16
  hands.forEach((o,i)=>{let u=i?1:-1,p=i?left:right;o.visible=!weapon;o.position.set(.07+p*.65+fly*.51-u*walk*.105,-.218+p*.24+fly*.34,u*(.411-.09*p))})
  strip.rotation.z=-.47-fly*.84+Math.sin(t*9)*.095
 }}
}


