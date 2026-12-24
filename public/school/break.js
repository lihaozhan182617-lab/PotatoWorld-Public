import {paint} from './art.js'
import {grid,lines} from './budget.js'
import {fractureEdges} from './fracture.js'
import {buildFrame,unsupported,strength} from './bearing.js'
import {floorAt} from './ground.js'
import {masonry} from './mass.js'
import * as T from './vendor/three.module.min.js'
export const V=T.Vector3, vec=(...v)=>new V(...v),rand=(a,b)=>a+Math.random()*(b-a)
export const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
surface.onBeforeCompile=paint
const crackMat=new T.LineBasicMaterial({color:0x342839}),quaternion=new T.Quaternion(),one=vec(1,1,1)
export function world(scene,sound=()=>{}){
 let buildings=[],zones=[],queue=[],active=[],fx=[],time=0,broken=0,combo=0,last=-10,total=0,collapses=0
 const spatial=grid(),cracks=lines(scene,crackMat)
 const fixed=new Map(),fallen=new Set()
 function obstacle(box,draw){
  const center=box.getCenter(vec()),key=Math.floor(center.x/32)+','+Math.floor(center.z/32)
  if(!fixed.has(key))fixed.set(key,{bounds:new T.Box3(),cells:[]})
  const region=fixed.get(key)
  region.bounds.union(box)
  const cell={box,center,draw,fixed:true,state:0,mat:draw?'木':'石',B:region}
  region.cells.push(cell);spatial.insert(cell)
 }
 const edges=fractureEdges(scene)
 const piles=new Map()
 const direct=new Map(),dirty=new Set()
 const transfers=new Map()
 let domino=0,secondary=0,failedCount=0,chainBroken=0,secondaryBudget=0
 let quality=1,reserveUntil=0
 // Leave room for the next facade during a continuous charge.
 const secondaryLimit=()=>time<reserveUntil?[38,54,64][quality]:[78,110,125][quality]
 const pools=[],solid=masonry(sound,cloud,burst,impact)
 const dustMat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec2 st;varying vec3 tint;void main(){
 st=uv;tint=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 p.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 st;varying vec3 tint;void main(){
 float r=length(st-.5)*2.+.08*sin(st.x*25.)*cos(st.y*16.);
 float a=(1.-smoothstep(.25,1.,r))*.52+.44*(1.-smoothstep(.68,.76,r));
 gl_FragColor=vec4(tint*(.8+smoothstep(.33,.58,st.y)*.3),a*.38);
 #include <colorspace_fragment>
 }`})
 function pool(geo,mat,n){
   let m=new T.InstancedMesh(geo,mat,n);m.setColorAt(0,new T.Color());m.count=0;m.frustumCulled=false;scene.add(m)
   let p={m,n,cursor:0,layers:[],slots:[]};pools.push(p);return p
 }
 let stone=new T.MeshLambertMaterial({flatShading:true})
 const chunks=[0,1,2].map(k=>{
  let g=new T.BoxGeometry(1,1,1),p=g.attributes.position
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x+.21*y*z*(k+1),y+.34*x*z,z+.41*x*y)}
  g.computeVertexNormals();return pool(g,stone,300)
 })
 let smoke=pool(new T.PlaneGeometry(2.7,2.7),dustMat,260),ringGeo=new T.TorusGeometry(1,.036,5,36)
 const dummy=new T.Object3D()
 function pose(a){
   dummy.position.copy(a.pos);dummy.rotation.copy(a.rot);dummy.scale.copy(a.scale);dummy.updateMatrix()
   a.p.m.setMatrixAt(a.i,dummy.matrix);a.p.m.instanceMatrix.needsUpdate=true
 }
 function spawn(p,pos,v,size,color,life){
   let i=p.cursor++%p.n;p.m.count=Math.min(p.n,p.m.count+1)
   const prior=p.layers[i]
   if(prior){
    const remaining=(piles.get(prior.key)||0)-prior.layer
    if(remaining>.001)piles.set(prior.key,remaining);else piles.delete(prior.key)
    p.layers[i]=null
   }
   if(p.slots[i])p.slots[i].expired=true
   let a={p,pos:pos.clone(),v,scale:size,rot:new T.Euler(rand(0,5),rand(0,5),rand(0,5)),age:0,life,i}
   p.m.setColorAt(i,new T.Color(color));p.m.instanceColor.needsUpdate=true;pose(a);p.slots[i]=a;active.push(a)
 }
 function cloud(pos,size=1,dark=false){
   spawn(smoke,pos,vec(rand(-3,3),rand(1,6),rand(-3,3)),one.clone().multiplyScalar(size),dark?0x514958:0xe5d4ba,rand(.35,1.4))
 }
 const freeRings=[]
 function recycle(m){scene.remove(m);freeRings.push(m)}
 function wave(pos,dir,r,fire=false){
   let m=freeRings.pop()||new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:fire?0xffab26:0xfff4cb,transparent:true,depthWrite:false}))
   m.material.color.set(fire?0xffab26:0xfff4cb);m.material.opacity=.42;m.scale.setScalar(.08)
   m.position.copy(pos);m.quaternion.setFromUnitVectors(vec(0,0,1),dir.clone().normalize());scene.add(m);fx.push({m,r,t:0})
   if(fire)for(let i=0;i<30;i++){
     spawn(smoke,pos,vec().randomDirection().multiplyScalar(rand(2,17)),one.clone().multiplyScalar(rand(1.5,4)),i%2?0xff6417:0xffd32b,.32)
     cloud(pos,rand(1,3),true)
   }
 }
 function burst(pos,dir,mat,n,big=false){
   let glass='窗玻'.includes(mat),wood=mat=='木',metal='金铝'.includes(mat)
   let color=glass?(Math.random()>.48?0xdffbff:0x74cdea):wood?0xc18a4c:metal?0x4a5265:mat=='砖'?0xbd5942:mat=='瓦'?0x526979:0xd0bda4
   for(let i=0;i<n;i++){
    let v=vec().randomDirection().multiplyScalar(rand(2,11)).addScaledVector(dir,rand(-1,9));v.y+=rand(2,9)
    let a=(glass?rand(.12,.56):rand(.19,.89))*(big&&i<2?3:glass?.62:1)
    spawn(chunks[i%3],pos,v,vec(a,a*(glass?.07:metal?.17:.83),a*(wood||metal?2.8:.73)),color,glass||i>5?rand(1,2):10)
   }
   for(let i=0;i<(glass?2:6);i++)cloud(pos,rand(.32,1.3))
 }
 function add(geo,cells,name){
   let mesh=new T.Mesh(geo,surface);scene.add(mesh)
   let B={mesh,name,cells,dead:0,hits:0,bounds:new T.Box3().setFromObject(mesh),fall:false}
   buildings.push(B);mesh.userData.B=B
   for(let c of cells){
    c.B=B;c.state=0;c.center=c.box.getCenter(vec());c.box.expandByScalar(.06);zones.push(c);spatial.insert(c)
   }
   total+=cells.length;return B
 }
 function crack(c,p,n){
  let pts=[],q=new T.Quaternion().setFromUnitVectors(vec(0,0,1),n.clone().normalize())
  for(let j=0;j<7;j++){
   let a=j*.9,last=p.clone().addScaledVector(n,.12)
   for(let i=0;i<4;i++){
    let to=vec(Math.cos(a),Math.sin(a),0).applyQuaternion(q).multiplyScalar(rand(.22,.68)).add(last)
    pts.push(last,to);last=to;a+=rand(-.63,.63)
   }
  }
  cracks.show(c,pts)
 }
 function clearCrack(c){cracks.clear(c)}
 function remove(c,dir,chain=false,limit=125){
  if(c.state>=3)return
  // Window trim and partitions scatter via the existing debris pool.
  const light=c.block&&['panel','wall','sill','header'].includes(c.block.role)
  if(!light&&!chain&&solid.moving>=limit){
   if(!direct.has(c))direct.set(c,dir.clone())
   return
  }
  direct.delete(c)
  clearCrack(c);c.state=chain?5:3;broken++
  let b=c.B
  edges.cut(c)
  if(light){
   const {position,normal}=b.mesh.geometry.attributes
   const lo=c.first*3,hi=c.end*3
   c.saved=position.array.slice(lo,hi);c.origN=normal.array.slice(lo,hi)
   for(let j=c.first;j<c.end;j++)position.setXYZ(j,c.center.x,c.center.y,c.center.z)
   position.addUpdateRange(lo,hi-lo);position.needsUpdate=true
  }else solid.release(c,dir,chain,chain&&solid.moving>=Math.min([56,92,108][quality],secondaryLimit()))
  b.dead++
  c.failing=false
  if(chain)chainBroken++
  if(b.plan&&c.block)dirty.add(b)
  burst(c.center,dir,c.mat,chain||light?3:9,false);if(chain&&!light)cloud(c.center,rand(1.2,2.7))
 }
 function evaluateFrames(){
  let changed=false
  for(const b of dirty){
   b.frame??=buildFrame(b)
   const lost=unsupported(b)
   if(!lost.length)continue
   const {across,middle}=b.frame
   const origin=lost[0].center
   const sign=origin[across]<middle?-1:1
   if(!b.fall||time-b.lastFall>.65){
    sound('fall',origin);collapses++;b.fall=true
   }
   b.lastFall=time
   for(const z of lost){
    const dir=vec(0,-.45,0)
    dir[across]=sign
    // Near supports give way first. The unsupported wing then peels away.
    const distance=z.center.distanceTo(origin)
    queue.push({z,dir,t:time+.11+distance*.021+Math.max(0,z.center.y-origin.y)*.016})
   }
   failedCount+=lost.length;changed=true
  }
  if(changed)queue.sort((a,b)=>b.t-a.t)
  dirty.clear()
 }
 // Only allow an energetic fragment to transfer energy once; never feed
 // static scenery or already scheduled fragments back into the chain.
 function impact(source,from,to,mass,speed){
  if(!secondaryBudget||speed<8||mass<6)return false
  const dir=vec().subVectors(to,from),distance=dir.length()
  if(distance<.001)return false
  dir.normalize()
  const ray=new T.Ray(from,dir),p=vec()
  let best=null,nearest=distance+.001
  for(const c of spatial.query(from,to)){
    if(c.fixed)continue
    const b=c.B
    if(c===source||c.state>=3||c.failing||direct.has(c)||(!b.dead&&c.mat==='内'))continue
    if(c.box.containsPoint(from)||!ray.intersectBox(c.box,p))continue
    const d=p.distanceTo(from)
    if(d<nearest){best=c;nearest=d}
  }
  if(!best)return false
  secondaryBudget--;secondary++
  const point=ray.at(nearest,p)
  const power=Math.min(5,Math.max(1,Math.floor(speed*Math.sqrt(mass)/36)))
  const across=source.B!==best.B&&source.B.plan&&best.B.plan
  damage(best,dir,power,point,best.mat,secondaryLimit())
  if(across&&mass*speed>220){
   let targets=transfers.get(source.B)
   if(!targets){targets=new Set();transfers.set(source.B,targets)}
   if(!targets.has(best.B)){
    targets.add(best.B);domino++
    const radius=Math.min(6,2+mass*speed/350)
    for(const c of spatial.query(point,point,radius)){
     if(c.B!==best.B||c===best||c.failing)continue
     const d=c.box.distanceToPoint(point)
     if(d<radius)damage(c,dir,Math.ceil(power*(1-d/radius)),point,c.mat,secondaryLimit())
    }
   }
  }
  sound('debris',point);burst(point,dir,best.mat,4)
  return true
 }
 function damage(c,dir,force,point,mat,limit){
  if(c.state>=3)return
  if(direct.has(c)){if(limit===125)remove(c,dir);return}
  c.damage=(c.damage||0)+force
  const hp=strength(c,mat)
  if(c.damage>=hp){remove(c,dir,false,limit);return}
  c.state=c.damage*2>=hp?2:1
  if(!c.mark)crack(c,point,dir.clone().negate())
 }
 function cast(origin,dir,dist,pad=0){
   let ray=new T.Ray(origin,dir),p=vec(),bb=new T.Box3(),best=null
   for(const c of spatial.query(origin,origin.clone().addScaledVector(dir,dist),pad)){
     const b=c.B
     if(c.state>=3||(!b.dead&&c.mat==='内'))continue
     bb.copy(c.box).expandByScalar(pad)
     if(!ray.intersectBox(bb,p))continue
     let d=p.distanceTo(origin)
     if(bb.containsPoint(origin)){if(dir.dot(vec().subVectors(c.center,origin))<=0)continue;d=0;p.copy(origin)}
     if(d<=dist){
      let mat=c.mat
      if(pad===0&&!c.fixed){
       let attr=b.mesh.geometry.attributes.position,colors=b.mesh.geometry.attributes.color
       let nearest=Infinity,A=vec(),B=vec(),C=vec(),pt=vec()
       for(let j=c.first;j<c.end;j+=3){
        A.fromBufferAttribute(attr,j);B.fromBufferAttribute(attr,j+1);C.fromBufferAttribute(attr,j+2)
        if(ray.intersectTriangle(A,B,C,false,pt)&&pt.distanceTo(origin)<nearest){
         nearest=pt.distanceTo(origin);p.copy(pt);mat=colors.getZ(j)>colors.getX(j)*1.3?'玻':c.mat=='玻'||c.mat=='窗'?'墙':c.mat
        }
       }
       if(nearest>dist)continue
       d=nearest
      }
      let normal=vec(),gap=Infinity
      for(const axis of ['x','y','z']){
       for(const side of ['min','max']){
        const delta=Math.abs(p[axis]-bb[side][axis])
        if(delta<gap){gap=delta;normal.set(0,0,0);normal[axis]=side==='min'?-1:1}
       }
      }
      if(pad&&normal.dot(dir)>=-1e-7)continue
      dist=d;best={c,p:p.clone(),d,mat,normal}
     }
   }
   return best
 }
 function hit(h,dir,power,r,fire=false){
   if(h.c?.fixed){
    const cell=h.c
    if(cell.draw&&power>=2){
     cell.draw(false);cell.state=3;fallen.add(cell)
     burst(h.p,dir,'木',7)
    }
    sound(cell.mat,h.p);return
   }
   if(h.ram)reserveUntil=time+.85
   let {p,c}=h
   if(h.ram&&power>=5)power+=1
   if(h.followThrough){
    damage(c,dir,power,p,h.mat||c.mat,125);return
   }
   combo=time-last<2.2?combo+1:1;last=time
   wave(p,dir,r*1.35,fire);sound(fire?'boom':h.mat||c?.mat||'石',p)
   const list=spatial.query(p,p,r).filter(z=>!z.fixed&&z!==c&&(z.B.dead||z.mat!=='内')&&z.box.distanceToPoint(p)<r)
   if(c)list.unshift(c)
   for(const z of list){
    if(z.state>=3)continue
    const force=z===c?power:Math.max(1,Math.ceil(power*(1-z.box.distanceToPoint(p)/r)))
    const point=z===c?p:z.box.clampPoint(p,vec())
    const mat=z===c?h.mat||z.mat:z.mat
    damage(z,dir,force,point,mat,z===c?125:secondaryLimit())
   }
   burst(p,dir,h.mat||c?.mat||'石',15)
 }
 function step(dt){
   time+=dt;if(time-last>2.2)combo=0
   let budget=Math.max(1,Math.ceil(dt*240))
   for(const [cell,dir] of direct){
    if(!budget||solid.moving>=secondaryLimit())break
    remove(cell,dir);budget--
   }
   evaluateFrames()
   while(budget&&queue.length&&queue.at(-1).t<=time){
    const {z,dir}=queue.pop()
    if(z.state>=3)continue
    remove(z,dir,true);budget--
   }
   secondaryBudget=2;solid.step(dt)
   for(let i=active.length-1;i>=0;i--){
    let a=active[i];if(a.expired){active[i]=active.at(-1);active.pop();continue}a.age+=dt
    if(a.age>a.life){a.scale.setScalar(0);pose(a);a.p.slots[a.i]=null;active[i]=active.at(-1);active.pop();continue}
    a.pos.addScaledVector(a.v,dt)
    if(a.p===smoke){a.scale.multiplyScalar(Math.exp(dt*(a.age<a.life*.54?1.55:-3.5)));a.v.multiplyScalar(1-dt*1.35)}
    else{
     a.v.y-=23*dt;a.rot.x+=dt*(a.scale.y<.08?13:4);a.rot.z+=a.v.x*dt
     const key=Math.floor(a.pos.x/1.6)+2048*Math.floor(a.pos.z/1.6)
     const height=piles.get(key)||0
     let ground=floorAt(a.pos)+a.scale.y*.46+height
     if(a.pos.y<ground){
      a.pos.y=ground;a.v.y=Math.abs(a.v.y)*.24;a.v.multiplyScalar(.68)
      if(a.scale.x>.82)sound('debris',a.pos)
      if(a.v.y<1&&a.life>5){
       a.rot.x=rand(-.26,.26);a.rot.z=rand(-.26,.26)
       a.key=key;a.layer=Math.min(a.scale.y*.44,1.25-height)
       piles.set(key,height+a.layer);a.p.layers[a.i]=a
       pose(a);a.p.slots[a.i]=null;active[i]=active.at(-1);active.pop();continue
      }
     }
    }
    pose(a)
   }
   for(let i=fx.length-1;i>=0;i--){let a=fx[i];a.t+=dt*3.4;a.m.scale.setScalar(a.r*Math.sqrt(a.t));a.m.material.opacity=.42*(1-a.t)
    if(a.t>=1){recycle(a.m);fx.splice(i,1)}}
 }
 function reset(){
   for(const tree of fallen){tree.state=0;tree.draw(true)}
   fallen.clear()
   cracks.reset();transfers.clear();domino=0;piles.clear();edges.reset();dirty.clear();secondary=failedCount=chainBroken=0;reserveUntil=0;queue=[];direct.clear();active=[];solid.clear();for(let p of pools)p.slots.length=p.layers.length=p.cursor=p.m.count=0
   for(let a of fx){recycle(a.m)}fx=[]
   for(let c of zones){
    c.mark=null;c.state=0;c.damage=0;c.failing=false;c.tilt=0
    if(c.saved){let a=c.B.mesh.geometry.attributes.position;a.array.set(c.saved,c.first*3);a.clearUpdateRanges();a.needsUpdate=true;let n=c.B.mesh.geometry.attributes.normal;n.array.set(c.origN,c.first*3);n.clearUpdateRanges();n.needsUpdate=true;c.saved=c.origN=null}
   }
   for(let b of buildings){b.dead=0;b.hits=0;b.fall=false}
   broken=combo=collapses=0
 }
 return {warm(p,d){burst(p,d,'石',6);wave(p,d,2)},setQuality(q){quality=q},obstacle,fixed,add,step,reset,cast,hit,cloud,wave,buildings,get stats(){return {broken,total,combo,collapses,domino,secondary,failedCount,chainBroken,pending:queue.length+direct.size,simple:solid.simple,active:active.length+solid.moving+solid.simple,bodies:solid.moving,rest:solid.rest,slabs:broken}}}
}








