import {batches,budget} from './renderBudget.js';
import {surfaceStyles} from './surfaces.js';
import {prepareRoom} from './prepareRoom.js';
import {neighbors} from './neighbors.js';
import {setupMirror} from './mirror.js';
import {macBook} from './mac/device.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {bindBooks} from './books/catalog.js';
import {reader} from './books/reader.js';
import './books/style.css';
import {roomLife} from './life.js';

const canvas=document.querySelector('canvas');
import './room-ui.js';
const status=document.querySelector('#status');
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(55,1,.018,55);
const controller=new AbortController();
const {signal}=controller;
let renderer;
const base=import.meta.env.BASE_URL;
let pending=0;
async function lightRoom(){
 const sky=await new THREE.TextureLoader().loadAsync(base+'reading/night.jpg').catch(()=>null);
 if(sky){
 sky.mapping=THREE.EquirectangularReflectionMapping;
 sky.colorSpace=THREE.SRGBColorSpace;
 scene.background=sky;
 scene.backgroundIntensity=1.45;}

}
async function loadModel(name){
 const response=await fetch(base+'models/'+name+'.bin',{signal});
 if(!response.ok)throw Error(name+' HTTP '+response.status);
 const total=Number(response.headers.get('content-length'));
 let bytes=0;
 const stream=response.body.pipeThrough(new TransformStream({
   transform(chunk,controller){
     bytes+=chunk.byteLength;
     if(name==='room33'&&total)document.getElementById('arrival').style.setProperty('--progress',bytes/total);
     if(name==='room33'&&total)status.textContent=bytes>=total?'正在布置书房…':'正在载入书房　'+Math.round(bytes/total*100)+'%';
     controller.enqueue(chunk);
   }
 })).pipeThrough(new DecompressionStream('gzip'));
 const buffer=await new Response(stream).arrayBuffer();
 return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'');
}
async function dragonModel(){
 const [gltf,map]=await Promise.all([loadModel('dragon'),dragonTexture()]);
 const mat=gltf.scene.children[0].material;
 map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;mat.map=map;
 return gltf;
}
async function dragonTexture(){
 const ext=renderer.extensions;
 if(ext.has('WEBGL_compressed_texture_s3tc')||ext.has('WEBGL_compressed_texture_astc')||ext.has('EXT_texture_compression_bptc')){
   let loader;
   try{
   const {KTX2Loader}=await import('three/addons/loaders/KTX2Loader.js');
   loader=new KTX2Loader().setTranscoderPath(base+'basis/').setWorkerLimit(1).detectSupport(renderer);
   return await loader.loadAsync(base+'models/dragon.ktx2')}
   catch{console.warn('使用兼容纹理')}
   finally{loader?.dispose()}
 }
 return new THREE.TextureLoader().loadAsync(base+'models/dragon.jpg');
}
async function start(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});
 const lighting=lightRoom();
 const [gltf,catalog,player,dragon]=await Promise.all([
   loadModel('room33'),
   fetch(base+'reading/catalog.json',{signal}).then(r=>r.json()),
   loadModel('potato'),dragonModel()
 ]);
 const model=gltf.scene;
 const aniso=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const cache=new Map();
 const style=surfaceStyles(signal);
 function shade(root){root.traverse(m=>{
   if(!m.isMesh)return;
   const original=m.material;
   if(!cache.has(original)){
     if(original.map)original.map.anisotropy=aniso;
     const material=new THREE.MeshLambertMaterial({name:original.name,map:original.map,
       color:original.color,side:original.side,alphaTest:original.alphaTest,
       transparent:original.transparent,opacity:original.opacity});
     cache.set(original,material);original.dispose();
   }
   m.material=cache.get(original);style(m);
 })}
 shade(model);
 prepareRoom(model);scene.add(model);await lighting;
 const entries=await bindBooks(model,catalog,aniso);
 model.updateMatrixWorld(true);
 const life=roomLife({scene,model,camera,draw:scheduleDraw,signal});
 life.pals=neighbors({model,dragon:dragon.scene.children[0],camera,life,draw:scheduleDraw,signal});
 const mirror=setupMirror({camera,life,model,avatar:player.scene,scene,signal,draw:scheduleDraw});
 const mac=macBook({model,camera,canvas,draw:scheduleDraw,entries,signal});
 const {update,mode,walk,special,addDecor}=reader({life,mirror,mac,camera,canvas,entries,model,defaults:catalog.defaults,draw:scheduleDraw,signal});
 const quality=budget(renderer,signal,scheduleDraw);
 const pages=batches(model,scene,signal);
 let last=0;
 function draw(now){
   pending=0;
   const owner=mode();
   const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
   const ratio=Math.min(Math.max([1,1.1,1.15][quality.level()],devicePixelRatio),[1,1.25,1.5][quality.level()],Math.sqrt([1600000,2300000,3100000][quality.level()]/(width*height)));
   if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setDrawingBufferSize(width,height,ratio);
   const active=owner==='Computer' ? mac.update(now,width,height) : update(Math.min(.1,(now-last)/1000),width/height,now);
   if(canvas.dataset.mode!==mode())canvas.dataset.mode=mode();
   last=now;
   const exploring=mode()==='Exploration';
   life.update(now,mode(),walk);
   mirror.sync(camera,exploring||canvas.dataset.view==='mirror'&&mode()==='Focus',now,exploring?walk:null,quality.level());
   pages();quality.render(scene,camera);
   mirror.closet.preview(renderer,now);
   status.textContent='';document.getElementById('back').hidden=true;
   if(active)scheduleDraw();
 }
 function scheduleDraw(){if(!pending)pending=requestAnimationFrame(draw)}
 window.addEventListener('resize',scheduleDraw,{signal});
 canvas.addEventListener('webglcontextrestored',scheduleDraw,{signal});
 if(new URLSearchParams(location.search).has('qa')){
   window.bookQA={revision:THREE.REVISION,quality,special,walk,life,mode,mac,entries,camera,renderer,model};
 }
 draw(performance.now());
 const retry=document.getElementById('retryDecor');
 async function loadDecor(){
   retry.hidden=true;
   try{
     const {scene:decor}=await loadModel('decor');
     if(signal.aborted)return;
     shade(decor);prepareRoom(decor);decor.traverse(o=>{if(o.isMesh)life.lighting.receive(o.material)});model.add(decor);
     decor.updateWorldMatrix(true,true);addDecor(decor);batches(decor,scene,signal);quality.register(decor);
     canvas.dataset.decor='ready';scheduleDraw();
   }catch(error){
     console.warn('部分装饰未加载',error);retry.hidden=false;
   }
 }
 retry.addEventListener('click',loadDecor,{signal});
 requestAnimationFrame(()=>{if(!signal.aborted){life.lighting.load();quality.load(model);loadDecor()}});
}
document.getElementById('retryRoom').onclick=()=>location.reload();
start().catch(error=>{
 controller.abort();cancelAnimationFrame(pending);document.getElementById('back').hidden=false;document.getElementById('retryRoom').hidden=false;console.error(error);status.textContent='书房加载失败，请检查 WebGL 2 支持和模型文件后刷新。';
});
function disposeRoom(){
 scene.background?.dispose();controller.abort();cancelAnimationFrame(pending);
 const maps=new Set();
 scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.map)maps.add(o.material.map);o.material.dispose()}});
 maps.forEach(t=>t.dispose());renderer?.dispose();
}
if(import.meta.hot)import.meta.hot.dispose(disposeRoom);
window.addEventListener('pagehide',e=>{if(!e.persisted)disposeRoom()},{signal});



