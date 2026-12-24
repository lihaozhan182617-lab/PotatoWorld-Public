import * as T from './vendor/three.module.min.js'

// Existing slabs supply the footprint and story elevations. Keep all exterior vertices.
export function rebuild(id,group,parts,p,c){
 const first=parts.findIndex(a=>a[2]==='内')
 if(first<=0||![3,4,6,7].includes(group))return {parts,p,c}
 const start=parts[first][0],bounds=new T.Box3(),levels=new Set()
 for(let i=first;i<parts.length;i++){
  const [l,r]=parts[i]
  const box=new T.Box3().setFromArray(p.subarray(3*l,3*r))
  bounds.union(box);levels.add(box.min.y)
 }
 const elevations=[...levels].sort((a,b)=>a-b)
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const sideways=size.z>size.x
 const length=Math.max(size.x,size.z)-1,depth=Math.min(size.x,size.z)-1
 const tower=group===6
 const hall=group===4||group===3&&depth>28
 const dorm=group===7&&depth<28
 const broad=depth>28
 const kind=tower?'atrium':hall?'gym':broad?'gallery':dorm?'dorm':'classroom'
 const bays=Math.max(2,Math.round(length/(dorm?5.8:8)))
 const span=length/bays,aisle=Math.min(depth*.3,dorm?2.6:3.25)
 const shapes=[],posts=[],floors=[]
 const style={slab:[135,114,89],hall:[206,166,113],column:[178,159,124],beam:[93,100,110],
  wall:[185,168,138],panel:[81,145,139],sill:[75,116,129],header:[181,169,150]}
 function part(role,level,bay,x,y,z,w,h,d,supports=[]){
  const shape={role,level,bay,supports,dim:sideways?[d,h,w]:[w,h,d],
   center:[center.x+(sideways?z:x),y,center.z+(sideways?x:z)]}
  shapes.push(shape)
  return first+shapes.length-1
 }
 for(const [level,base] of elevations.entries()){
  const typical=level?base-elevations[level-1]:4.05
  let rise=elevations[level+1]!==undefined?elevations[level+1]-base:Math.max(typical,bounds.max.y-base)
  if(tower&&level===elevations.length-1&&base<10)rise=Math.min(rise,10-base)
  if(rise<2.9||rise>6)throw Error('Unexpected story height '+id+' '+rise)
  const y=base+.26,h=rise-.26
  posts[level]=[];floors[level]=[]
  if(broad||tower){
   // Open court, auditorium or atrium. Upper levels have perimeter galleries.
   const width=Math.min(depth*.19,6)
   for(let i=0;i<bays;i++){
    const x=(i+.5)*span-length/2
    const supports=level?posts[level-1][i]:[]
    const row=posts[level][i]=[]
    for(const sign of [-1,1]){
     const z=sign*(depth-width)/2
     const slab=part('slab',level,i,x,base+.13,z,span,.26,width,supports)
     for(const side of [-1,1]){
      const post=part('column',level,i,x,y+(h-.4)/2,z+side*(width/2-.34),.48,h-.4,.48,[slab])
      row.push(post)
      part('header',level,i,x,y+h-.2,z+side*(width/2-.34),span,.4,.48,[post])
     }
     if(level)part('sill',level,i,x,base+.76,sign*(depth/2-width+.1),span,1,.16,[slab])
    }
    const gap=depth-2*width
    const segments=Math.ceil(gap/8)
    for(let n=0;n<segments;n++){
     const z=(n+.5)*gap/segments-gap/2
     if(!level||!i||i===bays-1)part('hall',level,i,x,base+.13,z,span,.26,gap/segments,supports)
     if(level===elevations.length-1){
      const overhang=.1*(Number(n===0)+Number(n===segments-1))
      const adjust=.05*(Number(n===segments-1)-Number(n===0))
      part('beam',level,i,x,y+h-.27,z+adjust,.48,.54,gap/segments+overhang,row)
     }
    }
   }
   continue
  }
  for(let i=0;i<bays;i++){
   const x=(i+.5)*span-length/2
   const below=level?[...posts[level-1][i],...posts[level-1][i+1]]:[]
   const ids=floors[level][i]=[]
   for(const sign of [-1,1]){
    const width=(depth-aisle)/2
    ids.push(part('slab',level,i,x,base+.13,sign*(aisle+width)/2,span,.26,width,below))
   }
   ids.push(part('hall',level,i,x,base+.13,0,span,.26,aisle,below))
  }
  for(let i=0;i<=bays;i++){
   const x=i*span-length/2+(i===0?.2:i===bays?-.2:0)
   const footing=floors[level][Math.min(i,bays-1)]
   const pair=posts[level][i]=[]
   for(const sign of [-1,1]){
    pair.push(part('column',level,i,x,y+h/2,sign*(aisle/2+.19),.38,h,.38,footing))
    if(i&&i<bays)part('wall',level,i,x,y+h/2,sign*(depth/2+aisle/2+.38)/2,.2,h,(depth-aisle)/2-.38,footing)
   }
   part('beam',level,i,x,y+h-.16,0,.34,.32,aisle,pair)
  }
  for(let i=0;i<bays;i++){
   const x=(i+.5)*span-length/2
   for(const sign of [-1,1]){
    const z=sign*(aisle/2+.19),clear=span-.38-(i===0||i===bays-1?.2:0)
    const mid=x+(i===0?.1:i===bays-1?-.1:0)
    const door=dorm?1.22:1.55,wall=clear-door,offset=sign*door/2
    const bearing=[posts[level][i][sign>0?1:0],posts[level][i+1][sign>0?1:0]]
    part('header',level,i,mid,y+h-.2,z,clear,.4,.32,bearing)
    const support=[floors[level][i][sign>0?1:0]]
    part('panel',level,i,mid+offset,y+.53,z,wall,1.06,.17,support)
    part('sill',level,i,mid+offset,y+1.1,z,wall,.08,.22,support)
    part('wall',level,i,mid+offset,y+h-.56,z,wall,.32,.17,support)
    for(const edge of [-1,1])part('wall',level,i,mid+offset+edge*(wall-.46)/2,y+1.14+(h-1.86)/2,z,.46,h-1.86,.17,support)
   }
  }
 }
 const next=parts.slice(0,first)
 const pos=new Float32Array(start*3+108*shapes.length),rgb=new Uint8Array(pos.length)
 pos.set(p.subarray(0,start*3));rgb.set(c.subarray(0,start*3))
 const baseCube=new T.BoxGeometry(),cube=baseCube.toNonIndexed(),unit=cube.attributes.position.array
 baseCube.dispose()
 let cursor=start
 for(const block of shapes){
  const color=style[block.role]
  for(let j=0;j<108;j++){
   const axis=j%3
   pos[cursor*3+j]=block.center[axis]+unit[j]*block.dim[axis]
   rgb[cursor*3+j]=color[axis]
  }
  next.push([cursor,cursor+36,'内',block]);cursor+=36
 }
 cube.dispose()
 return {parts:next,p:pos,c:rgb,plan:{id,kind,bays,aisle:broad||tower?0:aisle,elevations,sideways,old:parts.length-first,count:shapes.length}}
}




