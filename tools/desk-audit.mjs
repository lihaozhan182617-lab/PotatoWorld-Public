// Node 24, project root. Check plant/chick surface contact in world metres.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Vector3,Box3,Ray,Triangle} from 'three';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const meshes=[];
for(const part of ['room33','decor']){
 const data=gunzipSync(readFileSync('public/models/'+part+'.bin'));
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 scene.updateMatrixWorld(true);
 scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
}
const plant=meshes.find(m=>m.name.includes('小草坪加杨树'));
const bird=meshes.find(m=>/汽水鸡.*雪碧/.test(m.name));
function verts(m){
 const v=m.geometry.attributes.position;
 return Array.from({length:v.count},(_,i)=>new Vector3().fromBufferAttribute(v,i).applyMatrix4(m.matrixWorld));
}
const box=m=>new Box3().setFromPoints(verts(m));
const b=box(plant),c=box(bird);
console.log('plant',b,'bird',c);
console.log('overlap candidates',meshes.filter(m=>m!==plant&&b.intersectsBox(box(m))).map(m=>m.name));
const top=new Vector3(),ray=new Ray(),hit=new Vector3();
const tree=verts(plant),idx=plant.geometry.index.array;
function height(x,z){
 ray.origin.set(x,1.1,z);ray.direction.set(0,-1,0);
 let y=.766;
 for(let i=0;i<idx.length;i+=3)if(ray.intersectTriangle(tree[idx[i]],tree[idx[i+1]],tree[idx[i+2]],false,hit))y=Math.max(y,hit.y);
 return y;
}
c.getCenter(top);
for(let z=top.z-.016;z<=top.z+.017;z+=.008){
 const row=[];
 for(let x=top.x-.016;x<top.x+.017;x+=.008)row.push(Math.round(height(x,z)*1000));
 console.log('canopy mm',row);
}
console.log('bird bottom mm',Math.round(c.min.y*1000));

