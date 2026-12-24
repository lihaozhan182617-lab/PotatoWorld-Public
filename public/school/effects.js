import * as T from './vendor/three.module.min.js'

export function effects(scene,hero){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const glow=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity,side:T.DoubleSide})
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(0,0,1),direction=new T.Vector3()
 const charge=new T.Group(),rings=[]
 const circle=new T.TorusGeometry(1,.021,5,52)
 for(let i=0;i<3;i++){
  const ring=new T.Mesh(circle,glow(i===1?0xff8d24:0xfff6ac,.88))
  charge.add(ring);rings.push(ring)
 }
 const point=new T.Object3D(),motes=new T.InstancedMesh(new T.OctahedronGeometry(1),glow(0xfff8bf,.91),38)
 motes.frustumCulled=false;charge.add(motes);scene.add(charge)
 const wakes=[]
 const body=hero.pivot.children[0]
 for(let i=0;i<4;i++){
  const m=new T.Mesh(body.geometry,glow(i%2?0xffdd6a:0xe7ffff,0))
  m.material.side=T.FrontSide
  scene.add(m);wakes.push(m)
 }
 const stream=new T.InstancedMesh(new T.CylinderGeometry(.012,.027,1,4),glow(0xe9fdff,.6),26)
 stream.frustumCulled=false;scene.add(stream)
 const shocks=[]
 for(let i=0;i<6;i++){
  const hoop=new T.Mesh(circle,glow(0xfff3c5,0))
  scene.add(hoop);shocks.push(hoop)
 }
 let next=0,stamp=-1,sprinting=false
 function shock(p,normal,height,hot){
  const m=shocks[next++%shocks.length]
  m.position.copy(p);m.quaternion.setFromUnitVectors(axis,normal)
  m.material.color.set(hot?0xffbc52:0xd7ffff)
  m.userData={age:0,height};m.visible=true
 }
 function reset(){
  for(const m of [...shocks,...wakes,charge,stream])m.visible=false
  for(const m of wakes)m.material.opacity=0
  next=0;stamp=-1;sprinting=false
 }
 reset()
 const tangent=new T.Vector3(),side=new T.Vector3(),rotation=new T.Quaternion()
 function tick(dt,time,velocity,h,boost,power,first,q){
  const pos=hero.root.position
  direction.copy(velocity).normalize()
  const speed=velocity.length()
  if(speed>105&&!sprinting){shock(pos,direction,h,false);sprinting=true}
  if(speed<75)sprinting=false
  if(time-stamp>.041&&speed>56&&boost>.18&&!first&&q>0&&!reduced){
   const last=wakes.pop()
   last.position.copy(pos);last.quaternion.copy(body.getWorldQuaternion(rotation))
   last.scale.setScalar(h*.98);last.material.opacity=.19*boost
   wakes.unshift(last);stamp=time
  }
  for(const m of wakes){
   m.material.opacity=Math.max(0,m.material.opacity-dt*.95)
   m.visible=m.material.opacity>0&&!first&&!reduced&&q>0&&boost>.1
  }
  stream.visible=boost>.16&&speed>40&&!reduced
  if(stream.visible){
   side.crossVectors(direction,Math.abs(direction.y)>.96?axis:up).normalize()
   tangent.crossVectors(direction,side)
   point.quaternion.setFromUnitVectors(up,direction)
   stream.count=[9,17,26][q]
   for(let i=0;i<stream.count;i++){
    const a=i*2.4,phase=(time*2.7+i*.311)%1,width=h*(.59+i%3*.087)
    point.position.copy(pos).addScaledVector(side,Math.cos(a)*width).addScaledVector(tangent,Math.sin(a)*width).addScaledVector(direction,h*(.4-2.25*phase))
    point.scale.set(h*.17,h*(.18+phase*.77),h*.17);point.updateMatrix();stream.setMatrixAt(i,point.matrix)
   }
   stream.material.opacity=.63*boost;stream.instanceMatrix.needsUpdate=true
  }
  charge.visible=power>.015&&!first
  if(charge.visible){
   hero.hands[1].getWorldPosition(charge.position)
   charge.scale.setScalar(h*(.13+.114*power))
   rings.forEach((ring,i)=>{
    ring.rotation.set(i*1.4+time*2,time*3+i,0)
    ring.scale.setScalar(.89+.17*Math.sin(time*11+i*2))
   })
   motes.count=[12,25,38][q]
   for(let i=0;i<motes.count;i++){
    const angle=i*2.4+time*2,radius=1.1+1.7*((i*.383+1-time*1.19%1)%1)
    point.position.set(Math.cos(angle),Math.sin(angle),Math.sin(i*1.7)).multiplyScalar(radius)
    point.scale.setScalar(.046+.036*power);point.updateMatrix();motes.setMatrixAt(i,point.matrix)
   }
   motes.instanceMatrix.needsUpdate=true
  }
  for(const m of shocks)if(m.visible){
   const a=m.userData;a.age+=dt*2.25
   m.scale.setScalar(a.height*(.2+Math.sqrt(a.age)*1.32))
   m.material.opacity=(1-a.age)*.84;m.visible=a.age<1
  }
 }
 return {tick,shock,reset,reduced}
}

