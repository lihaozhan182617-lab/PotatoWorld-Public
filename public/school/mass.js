import {floorAt,campusFloor} from './ground.js'
import * as C from './vendor/cannon-es.js'
import * as T from './vendor/three.module.min.js'

// The actual facade geometry follows a proxy hull. Sleeping cells stay in the
// original draw batch; no extra draw call per fragment.
export function masonry(sound,puff,shatter,impact){
 let engine,live=[],rest=[],ballistic=[],clock=0,impacts=0
 const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),unit=new T.Vector3(1,1,1)
 function clear(){
  live=[];rest=[];ballistic=[];clock=impacts=0
  engine=new C.World({gravity:new C.Vec3(0,-22,0),allowSleep:true})
  engine.broadphase=new C.SAPBroadphase(engine)
  engine.solver.iterations=7
  engine.defaultContactMaterial.friction=.77
  engine.defaultContactMaterial.restitution=.09
  const ground=new C.Body({mass:0,shape:new C.Plane()})
  const f=campusFloor;ground.position.y=f.base;ground.quaternion.setFromEuler(-Math.PI/2,0,0);engine.addBody(ground)
  const campus=new C.Body({mass:0,shape:new C.Box(new C.Vec3(f.x,16,f.z))})
  campus.position.set(0,f.top-16,f.center);engine.addBody(campus)
 }
 clear()
 function update(o){
  const {cell:c,body}=o,geo=c.B.mesh.geometry,a=geo.attributes.position,n=geo.attributes.normal
  q.copy(body.quaternion);m.makeRotationFromQuaternion(q)
  for(let j=0;j<c.saved.length;j+=3){
   let i=c.first+j/3
   v.fromArray(o.fracture,j).sub(c.center).applyMatrix4(m).add(body.position);a.setXYZ(i,v.x,v.y,v.z)
   v.fromArray(c.origN,j).applyMatrix4(m);n.setXYZ(i,v.x,v.y,v.z)
  }
  for(let attr of [a,n]){attr.addUpdateRange(c.first*3,c.saved.length);attr.needsUpdate=true}
 }
 function settle(i){
  let o=live[i];live.splice(i,1);update(o)
  let b=o.body;b.type=C.Body.STATIC;b.mass=0;b.updateMassProperties();b.sleep()
  rest.push(b);if(rest.length>155)engine.removeBody(rest.shift())
 }
 function release(c,dir,chain,simple=false){
  let g=c.B.mesh.geometry,first=c.first*3,last=c.end*3
  c.saved=g.attributes.position.array.slice(first,last);c.origN=g.attributes.normal.array.slice(first,last)
  // Keep the backed curtain wall, but break thin panes away from their trim.
  let fracture=c.saved.slice(),glass=0,glint=null
  const rgb=g.attributes.color
  for(let j=0;j<fracture.length;j+=9){
   let i=c.first+j/3
   if(rgb.getZ(i)>rgb.getX(i)*1.85 && c.B.name!==6 && c.B.name!=='test'){
    glint??=new T.Vector3().fromArray(fracture,j)
    for(let k=0;k<9;k+=3)c.center.toArray(fracture,j+k)
    glass++
   }
  }
  if(glass)shatter(glint,dir,'玻',chain?4:14)
  const factor=chain?.975:.954
  for(let j=0;j<fracture.length;j+=3){
   const x=fracture[j],y=fracture[j+1],z=fracture[j+2]
   let chip=(Math.sin(x*6.3+y*9.5+z*3.2)+Math.sin(x*13-z*6.1))*.023
   fracture[j]=c.center.x+(x-c.center.x)*(factor+chip)
   fracture[j+1]=c.center.y+(y-c.center.y)*(factor-chip)
   fracture[j+2]=c.center.z+(z-c.center.z)*(factor+chip*.8)
  }
  let size=c.box.getSize(new T.Vector3()),half=size.clone().multiplyScalar(factor*.477).clampScalar(.16,4.6)
  let mass=Math.min(120,Math.max(2,half.x*half.y*half.z*(c.block?.role==='column'?32:13)))
  // When a whole wing falls, keep large panels visible even at the solver cap.
  const tilt=chain?Math.min(1.2,.18+c.center.y*.035):0
  if(simple){
   const body={position:c.center.clone(),quaternion:new T.Quaternion()}
   const axis=new T.Vector3(dir.z,0,-dir.x).normalize()
   ballistic.push({body,fracture,cell:c,axis,age:0,dir,tilt,half})
   return
  }
  let b=new C.Body({mass,shape:new C.Box(new C.Vec3(half.x,half.y,half.z)),linearDamping:.16,angularDamping:.34,sleepSpeedLimit:.68,sleepTimeLimit:.55})
  b.position.copy(c.center)
  const R=()=>Math.random()-.5,s=chain?2+tilt*2.5:Math.min(21,8+30/Math.sqrt(mass))
  b.velocity.set(dir.x*s+R()*3,chain?-2:dir.y*s+1.7+Math.random(),dir.z*s+R()*3)
  b.angularVelocity.set(R()*3.1,R()*1.9,R()*3.8)
  if(chain)b.angularVelocity.set(dir.z*tilt,R()*.35,-dir.x*tilt)
  const o={fracture,body:b,cell:c,age:0,next:0,prev:c.center.clone(),spent:false}
  b.addEventListener('collide',e=>{
   if(clock<o.next||impacts>4||o.age<.1||Math.abs(e.contact.getImpactVelocityAlongNormal())<4.8)return
   o.next=clock+.55;impacts++
   let p=new T.Vector3().copy(b.position);p.y=Math.max(floorAt(p),p.y-half.y*.67)
   sound('debris',p)
   for(let i=0;i<4;i++)puff(p,1+Math.random()*1.5)
  })
  engine.addBody(b);live.push(o)
 }
 function step(dt){
  for(let i=ballistic.length-1;i>=0;i--){
   const o=ballistic[i],p=o.body.position
   o.age+=dt
   p.copy(o.cell.center).addScaledVector(o.dir,o.age*(2+o.tilt*2.5))
   p.y-=11*o.age*o.age
   const angle=Math.min(Math.PI/2,o.age*o.tilt)
   o.body.quaternion.setFromAxisAngle(o.axis,angle)
   const width=Math.abs(o.axis.x)*o.half.z+Math.abs(o.axis.z)*o.half.x
   const bottom=floorAt(p)+Math.cos(angle)*o.half.y+Math.sin(angle)*width
   if(p.y<=bottom){
    p.y=bottom;ballistic.splice(i,1)
    if(i%5===0)puff(p,2)
   }
   update(o)
  }
  if(!live.length)return
  clock+=dt;impacts=0;engine.step(1/60,dt,5)
  for(let i=live.length-1;i>=0;i--){
   let o=live[i];o.age+=dt
   const body=o.body
   if(!o.spent&&o.age>.08&&o.age<4&&body.velocity.length()>8){
    o.spent=impact(o.cell,o.prev,body.position,body.mass,body.velocity.length())
    if(o.spent)body.velocity.scale(.42,body.velocity)
   }
   o.prev.copy(body.position)
   if(o.body.sleepState===C.Body.SLEEPING||(o.body.velocity.length()<.55&&o.body.angularVelocity.length()<.5&&o.age>2))settle(i)
   else update(o)
  }
 }
 return {clear,step,release,get moving(){return live.length},get simple(){return ballistic.length},get rest(){return rest.length}}
}

