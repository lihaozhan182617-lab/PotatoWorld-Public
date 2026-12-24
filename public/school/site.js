import * as T from './vendor/three.module.min.js'
import {floorAt} from './ground.js'

// Use the real vertical faces of stands, railings, lamps and sports fixtures.
// Large ground markings and low trim never form invisible walls.
export function addFixtures(w,geo){
 const p=geo.attributes.position
 const seen=new Set(),box=new T.Box3(),size=new T.Vector3()
 for(let i=0;i<p.count;i+=3){
  box.setFromArray(p.array.subarray(3*i,3*i+9));box.getSize(size)
  if(box.max.y<.85||Math.max(size.x,size.z)>125)continue
  if(Math.min(size.x,size.z)>.36&&size.y>.18)continue
  if(size.y<=.18&&(size.x<.3||size.z<.3||Math.max(size.x,size.z)>14))continue
  const key=[...box.min,...box.max].join(',')
  if(seen.has(key))continue
  seen.add(key);w.obstacle(box.clone().expandByScalar(.045))
 }
}

export function plant(w,trees,crown,trunk){
 const stats={moved:0,lowered:0,omitted:0,planted:0}
 const dummy=new T.Object3D(),v=new T.Vector3()
 const blocks=w.buildings.filter(b=>b.name!==5).map(b=>b.bounds)
 const nearby=new Map(),step=5
 function free(x,z,h){
  v.set(x,floorAt({x,z})+5*h,z)
  if(blocks.some(b=>b.distanceToPoint(v)<3*h+.3))return false
  const ix=Math.floor(x/step),iz=Math.floor(z/step)
  for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++){
   const other=nearby.get(i+','+j)
   if(other?.some(pt=>Math.hypot(pt.x-x,pt.z-z)<1.25))return false
  }
  const key=ix+','+iz
  if(!nearby.has(key))nearby.set(key,[])
  nearby.get(key).push({x,z})
  return true
 }
 for(const [ox,oz,h] of trees){
  let x=ox,z=oz,found=free(x,z,h)
  for(let n=0;!found&&n<144;n++){
   const radius=2+Math.floor(n/12)*2
   x=ox+Math.cos(n*Math.PI/6)*radius;z=oz+Math.sin(n*Math.PI/6)*radius
   if(floorAt({x,z})===floorAt({x:ox,z:oz}))found=free(x,z,h)
  }
  if(!found){stats.omitted++;continue}
  if(x!==ox||z!==oz)stats.moved++
  const y=floorAt({x,z})<0?-31.58:-.04,index=stats.planted++
  if(y<-1)stats.lowered++
  function draw(visible){
   dummy.position.set(x,y+2*h,z);dummy.scale.set(1,4*h,1)
   if(!visible)dummy.scale.setScalar(0)
   dummy.updateMatrix();trunk.setMatrixAt(index,dummy.matrix)
   dummy.position.y=y+5*h;dummy.scale.set(3*h,4*h,3*h)
   if(!visible)dummy.scale.setScalar(0)
   dummy.updateMatrix();crown.setMatrixAt(index,dummy.matrix)
   trunk.instanceMatrix.needsUpdate=crown.instanceMatrix.needsUpdate=true
  }
  draw(true)
  crown.setColorAt(index,new T.Color().setHSL(.284+.032*Math.sin(index),.47,.47+.064*Math.sin(index*11)))
  w.obstacle(new T.Box3(new T.Vector3(x-.18,y,z-.18),new T.Vector3(x+.18,y+4*h,z+.18)),draw)
 }
 trunk.count=crown.count=stats.planted
 return stats
}


