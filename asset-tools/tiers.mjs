// Run from site root with Node 24 on Windows after npm ci in asset-tools.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gzipSync,gunzipSync} from 'node:zlib';
import sharp from 'sharp';
import {MeshoptSimplifier} from 'meshoptimizer';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Vector3} from 'three';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const root='public/models/';
const b=gunzipSync(fs.readFileSync('asset-tools/sources/dragon.bin'));
const end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
const image=j.bufferViews[j.images[0].bufferView],start=end+8+(image.byteOffset||0);
const photo=b.subarray(start,start+image.byteLength);
fs.writeFileSync(root+'dragon.jpg',photo);
await sharp(photo).png().toFile('asset-tools/dragon.png');
execFileSync('asset-tools/node_modules/basisu/bin/win/x64/basisu.exe',['-ktx2','-mipmap','-q','220','-file','asset-tools/dragon.png','-output_file',root+'dragon.ktx2']);
fs.unlinkSync('asset-tools/dragon.png');
// Retain the original geometry and drop unused normal data. Keep the source GLB outside dist.
const offset=j.bufferViews[2].byteOffset;
j.bufferViews=j.bufferViews.slice(2);
for(const v of j.bufferViews)v.byteOffset-=offset;
for(const a of j.accessors)a.bufferView-=2;
delete j.images;delete j.textures;delete j.samplers;
delete j.materials[0].normalTexture;delete j.materials[0].pbrMetallicRoughness.baseColorTexture;
j.buffers[0].byteLength-=offset;
const json=JSON.stringify(j),text=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4));
const glb=Buffer.concat([b.subarray(0,20),text,b.subarray(end,end+8),b.subarray(end+8+offset)]);
glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(text.length,12);glb.writeUInt32LE(glb.length-28-text.length,20+text.length);
fs.writeFileSync(root+'dragon.bin',gzipSync(glb));
await MeshoptSimplifier.ready;
const chunks=[];
for(const pack of ['room33','decor']){
 const data=gunzipSync(fs.readFileSync(root+pack+'.bin'));
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 scene.traverse(o=>{
   if(!o.isMesh||!o.geometry.index||o.geometry.index.count<30000||!/Headphone|学校|汽水鸡|青铜|恶魔电锯|人形装甲|格斯小猫|小草坪|巨舌茶杯|薄荷黄格|夜蓝目镜/.test(o.name))return;
   const g=o.geometry,p=g.attributes.position,index=g.index.array;
   if(p.count>65535)return;
   const points=new Float32Array(p.count*3),v=new Vector3();
   for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).toArray(points,3*i);
   const [idx,error]=MeshoptSimplifier.simplify(new Uint32Array(index),points,3,Math.floor(index.length*.36/3)*3,.006,['Permissive']);
   if(idx.length>index.length*.85)return;
   const name=Buffer.from(o.name),header=Buffer.alloc(12);
   header.writeUInt32LE(name.length);header.writeUInt32LE(index.length,4);header.writeUInt32LE(idx.length,8);
   chunks.push(header,name,Buffer.from(new Uint16Array(idx).buffer));
   console.log(o.name,index.length/3,idx.length/3,error);
 });
}
fs.writeFileSync(root+'detail.lod',gzipSync(Buffer.concat(chunks)));

