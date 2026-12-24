import * as T from './vendor/three.module.min.js'

// Accents on surviving cut edges only. A bounded ring replaces the oldest details.
export function fractureEdges(scene){
 const count=1800
 const rubble=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshLambertMaterial({flatShading:true}),count)
 rubble.frustumCulled=false;rubble.count=0
 scene.add(rubble)
 const dummy=new T.Object3D(),owners=[]
 let cursor=0
 function stamp(cell,p,axis,size,rebar){
  const i=cursor++%count
  owners[i]=cell
  dummy.position.copy(p)
  dummy.scale.setScalar(rebar?.028:size)
  dummy.scale[axis]=rebar?.46:size*1.65
  dummy.rotation.set(Math.random()*.26,Math.random()*.18,Math.random()*.28)
  dummy.updateMatrix()
  rubble.setMatrixAt(i,dummy.matrix)
  rubble.setColorAt(i,new T.Color(rebar?0x5b4840:cell.mat==='砖'?0xad6750:i%3?0xb7a58b:0x76695b))
  rubble.count=Math.min(cursor,count)
  rubble.instanceMatrix.needsUpdate=rubble.instanceColor.needsUpdate=true
 }
 function cut(c){
  for(let i=0;i<owners.length;i++)if(owners[i]===c){
   dummy.scale.setScalar(0);dummy.updateMatrix()
   rubble.setMatrixAt(i,dummy.matrix);rubble.instanceMatrix.needsUpdate=true;owners[i]=null
  }
  if(c.block&&!['slab','hall','column','beam'].includes(c.block.role))return
  const axes=['x','y','z'],p=new T.Vector3()
  let faces=0
  for(const neighbor of c.B.cells){
   if(neighbor===c||neighbor.state>=3||neighbor.failing||!!c.block!==!!neighbor.block)continue
   if(c.block&&neighbor.block.role!==c.block.role)continue
   if(!neighbor.box.intersectsBox(c.box))continue
   const overlap=neighbor.box.clone().intersect(c.box)
   const spans=overlap.getSize(new T.Vector3())
   const [normal,thin,along]=axes.slice().sort((a,b)=>spans[a]-spans[b])
   if(spans[normal]>.6||spans[along]<1||spans[thin]<.18)continue
   const n=Math.min(13,Math.ceil(spans[along]*2))
   for(let j=0;j<n;j++){
    overlap.getCenter(p)
    p[along]=overlap.min[along]+(j+.5)*spans[along]/n
    const bar=c.block&&j%5===2
    if(bar)p[normal]+=.17*Math.sign(c.center[normal]-neighbor.center[normal])
    stamp(neighbor,p,normal,Math.min(.12+Math.random()*.22,spans[thin]*.52),bar)
   }
   if(++faces>=4)break
  }
 }
 function reset(){rubble.count=cursor=owners.length=0}
 return {cut,reset}
}

