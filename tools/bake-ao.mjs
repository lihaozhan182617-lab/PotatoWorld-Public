// Run from site root: node tools/bake-ao.mjs. Bake room33 and decor, no browser needed.
import fs from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const X=180,Y=128,Z=256,S=X*Y
const vox=new Uint8Array(S*Z),ao=new Uint8Array(vox.length)
const point=(p,i,m)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(m).add(offset).multiplyScalar(50)
const offset=new Vector3(1.78,.04,.04)
function mark(x,y,z){
 x=Math.floor(x);y=Math.floor(y);z=Math.floor(z)
 if(x>=0&&x<X&&y>=0&&y<Y&&z>=0&&z<Z)vox[x+y*X+z*S]=1
}
for(const pack of ['room33','decor']){
 const b=gunzipSync(fs.readFileSync('public/models/'+pack+'.bin'))
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
   if(!o.isMesh||/气球|汽水鸡|痞子鼠鼠|捕蝇草|甜点|巨舌|扣环|人像吊牌/.test(o.name))return
   const p=o.geometry.attributes.position,index=o.geometry.index?.array
   const pts=Array.from({length:p.count},(_,i)=>point(p,i,o.matrixWorld))
   if(o.name.includes('正墙'))console.log('window',...[0,1].map(i=>[...new Set(pts.map(v=>(v.getComponent(i)/50-offset.getComponent(i)).toFixed(3)))].slice(0,18)))
   for(let j=0;j<(index?.length??p.count);j+=3){
     const a=pts[index?.[j]??j],b=pts[index?.[j+1]??j+1],c=pts[index?.[j+2]??j+2]
     const n=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))*1.7))
     for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){
       const t=u/n,w=v/n,l=1-t-w
       mark(a.x*l+b.x*t+c.x*w,a.y*l+b.y*t+c.y*w,a.z*l+b.z*t+c.z*w)
     }
   }
 })
}
// Store weighted sky obstruction at free cells. Surfaces sample on their outward side.
const rays=[]
for(let i=0;i<36;i++){
 const dy=(i+.5)/18-1,r=Math.sqrt(1-dy*dy),dx=r*Math.cos(i*2.39996),dz=r*Math.sin(i*2.39996)
 rays.push(Array.from({length:12},(_,j)=>Math.round(dx*(j+1))+X*Math.round(dy*(j+1))+S*Math.round(dz*(j+1))))
}
for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++){
 const i=x+X*y+z*S
 if(vox[i]){ao[i]=225;continue}
 let sum=0
 for(const ray of rays){
   for(let k=0;k<12;k++)if(vox[i+ray[k]]){sum+=(12-k)/12;break}
 }
 ao[i]=Math.round(63*sum/36)*4
}
const bytes=gzipSync(ao,{level:9})
fs.writeFileSync('public/models/room-ao.bin',bytes)
console.log('AO',bytes.length)

