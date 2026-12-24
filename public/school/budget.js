import * as T from './vendor/three.module.min.js'

// Horizontal swept bounds, including objects spanning several buckets.
export function grid(){
 const buckets=new Map(),tile=n=>Math.floor(n/12)
 let serial=0
 function insert(c){
  for(let x=tile(c.box.min.x);x<=tile(c.box.max.x);x++)
   for(let z=tile(c.box.min.z);z<=tile(c.box.max.z);z++){
    const key=x*4096+z
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push(c)
   }
 }
 function query(a,b,r=0){
  const results=[],stamp=++serial
  const x1=tile(Math.max(a.x,b.x)+r),z1=tile(Math.max(a.z,b.z)+r)
  for(let x=tile(Math.min(a.x,b.x)-r);x<=x1;x++)
   for(let z=tile(Math.min(a.z,b.z)-r);z<=z1;z++){
    const group=buckets.get(x*4096+z)
    if(group)for(const c of group){
     if(c.stamp===stamp||c.state>=3)continue
     c.stamp=stamp;results.push(c)
    }
   }
  return results
 }
 return {insert,query}
}

export function lines(scene,mat){
 const capacity=768,stride=7*4*2
 const geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(capacity*stride*3),3)
 points.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',points)
 const mesh=new T.LineSegments(geo,mat),owners=[]
 mesh.frustumCulled=false;geo.setDrawRange(0,0);scene.add(mesh)
 let cursor=0
 function update(i){points.addUpdateRange(i*stride*3,stride*3);points.needsUpdate=true}
 function show(c,pts){
  const i=cursor++%capacity
  if(owners[i])owners[i].mark=null
  owners[i]=c;c.mark=i+1
  pts.forEach((p,j)=>p.toArray(points.array,(i*stride+j)*3))
  geo.setDrawRange(0,Math.min(cursor,capacity)*stride);update(i)
 }
 function clear(c){
  if(!c.mark)return
  const i=c.mark-1;owners[i]=null;c.mark=null
  points.array.fill(0,i*stride*3,(i+1)*stride*3);update(i)
 }
 function reset(){owners.length=cursor=0;geo.setDrawRange(0,0);points.clearUpdateRanges()}
 return {show,clear,reset}
}

export function adaptive(apply){
 let cost=0,count=0,good=0
 return dt=>{
  if(dt<=0||dt>.1)return
  cost+=dt;count++
  if(cost<2)return
  const mean=cost/count
  if(mean>.022){apply(-1);good=0}
  else if(mean<.018){if(++good>=3){apply(1);good=0}}
  else good=0
  cost=count=0
 }
}

