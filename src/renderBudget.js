import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Keep all original scene nodes for picking, collisions, and book animation.
// Only combine opaque surfaces whose shaders use world coordinates.
export function batches(root,scene,signal){
 const buckets=new Map(),updates=[];
 root.updateWorldMatrix(true,true);
 root.traverseVisible(o=>{
   if(!o.isMesh||!o.material.isMeshLambertMaterial||o.material.transparent||o.material.map||o.geometry.attributes.plank||!o.geometry.attributes.normal)return;
   const name=o.material.name;
   if(!/^(白模 · |夜色 · (gold|paper|metal|ink|coral)|乌栗 · |层岩 · |岩桌 · |床缘 · |纸胶带 · |随拍 · |拉丝古铜|书挡 · 墨色边|NS · (柿子|发蓝钢|蓝染布|孔雀蓝漆|烟熏胡桃)|扣环 · |手铸 · )/.test(name))return;
   const key=o.material.id;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(o);
 });
 for(const list of buckets.values()){
   if(list.length<2)continue;
   const pieces=[],moving=[];
   let offset=0;
   for(const o of list){
     const g=o.geometry,part=new T.BufferGeometry();
     for(const key of ['position','normal']){
       const src=g.attributes[key],out=new T.BufferAttribute(new Float32Array(src.count*3),3);
       for(let i=0;i<src.count;i++)out.setXYZ(i,src.getX(i),src.getY(i),src.getZ(i));
       part.setAttribute(key,out);
     }
     part.setIndex(g.index||Array.from({length:g.attributes.position.count},(_,i)=>i));
     if(list[0].material.name==='白模 · 纸张')moving.push({o,offset,last:o.matrixWorld.clone()});
     offset+=g.attributes.position.count;
     part.applyMatrix4(o.matrixWorld);
     if(o.matrixWorld.determinant()<0){
       const a=part.index.array.slice();
       for(let i=0;i<a.length;i+=3){const tmp=a[i];a[i]=a[i+1];a[i+1]=tmp}
       part.setIndex(new T.BufferAttribute(a,1));
     }
     pieces.push(part);
   }
   const geo=mergeGeometries(pieces);
   pieces.forEach(g=>g.dispose());
   const merged=new T.Mesh(geo,list[0].material);
   merged.name='合批 · '+merged.material.name;
   merged.frustumCulled=!moving.length;
   scene.add(merged);
   // Layer 30 is visible to the room raycaster but to neither view camera.
   for(const o of list)o.layers.set(30);
   signal.addEventListener('abort',()=>{merged.removeFromParent();geo.dispose()},{once:true});
   if(moving.length)updates.push(()=>{
     for(const item of moving){
       const {o,offset,last}=item;
       o.updateWorldMatrix(true,false);
       if(last.equals(o.matrixWorld))continue;
       last.copy(o.matrixWorld);
       const normal=new T.Matrix3().getNormalMatrix(last),v=new T.Vector3();
       for(const key of ['position','normal']){
         const src=o.geometry.attributes[key],dst=geo.attributes[key];
         for(let i=0;i<src.count;i++){
           v.fromBufferAttribute(src,i);
           if(key==='position')v.applyMatrix4(last);else v.applyNormalMatrix(normal);
           dst.setXYZ(offset+i,v.x,v.y,v.z);
         }
         dst.needsUpdate=true;
       }
     }
   });
 }
 return ()=>{for(const update of updates)update()};
}

export function budget(renderer,signal,draw){
 const select=document.getElementById('quality');
 let choice='auto';
 try{choice=localStorage.getItem('room-quality')||choice}catch{}
 if(!['auto','high','medium','low'].includes(choice))choice='auto';
 select.value=choice;
 const gl=renderer.getContext();
 const device=gl.getExtension('WEBGL_debug_renderer_info');
 const software=device&&/SwiftShader|llvmpipe/i.test(gl.getParameter(device.UNMASKED_RENDERER_WEBGL));
 const auto=software||navigator.hardwareConcurrency<=4||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192?0:navigator.hardwareConcurrency>=12&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=16384?2:1;
 const level=()=>choice==='auto'?auto:['low','medium','high'].indexOf(choice);
 select.options[0].textContent='自动 · '+['低','中','高'][auto];
 select.addEventListener('change',()=>{
   choice=select.value;
   try{localStorage.setItem('room-quality',choice)}catch{}
   draw();
 },{signal});
 const variants=[],tiny=[],indices=new Map(),center=new T.Vector3();
 async function load(root){
   try{
     const r=await fetch(import.meta.env.BASE_URL+'models/detail.lod',{signal});
     if(!r.ok)throw Error(r.status);
     const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     const v=new DataView(buf),decoder=new TextDecoder();
     for(let i=0;i<buf.byteLength;){
       const n=v.getUint32(i,true),count=v.getUint32(i+4,true),len=v.getUint32(i+8,true);i+=12;
       const name=decoder.decode(new Uint8Array(buf,i,n));i+=n;
       indices.set(name,{count,array:new Uint16Array(buf.slice(i,i+2*len))});i+=2*len;
     }
     if(!signal.aborted){register(root);draw()}
   }catch(e){if(!signal.aborted)console.warn('远景网格不可用，沿用原模型',e)}
 }
 const seen=new WeakSet();
 function register(root){
   root.traverseVisible(o=>{
     if(!o.isMesh||seen.has(o))return;
     const high=o.geometry,idx=indices.get(o.name);
     if(idx&&high.index?.count===idx.count){
       const low=new T.BufferGeometry();
       for(const [k,a] of Object.entries(high.attributes))low.setAttribute(k,a);
       low.setIndex(new T.BufferAttribute(idx.array,1));
       high.computeBoundingSphere();low.boundingSphere=high.boundingSphere.clone();
       variants.push({o,high,low});
       seen.add(o);
     }else if(/^(笔夹|铆眼|旋件|吊架|线条|丝印|琴托|孔雀石|纸签|和纸胶带|书签|笔尖|笔帽|铅笔|压印|纸胶|螺旋|拉链|螺钉|铅芯)/.test(o.name)&&o.layers.isEnabled(0)){
       high.computeBoundingSphere();tiny.push(o);seen.add(o);
     }
   });
 }
 function render(scene,camera){
   const tier=level(),range=[1.45,2,2.8][tier];
   for(const {o,high,low} of variants){
     o.updateWorldMatrix(true,false);
     center.copy(high.boundingSphere.center).applyMatrix4(o.matrixWorld);
     if(camera.position.distanceTo(center)>range)o.geometry=low;
   }
   const hidden=[];
   for(const o of tiny){
     const b=o.geometry.boundingSphere;
     center.copy(b.center).applyMatrix4(o.matrixWorld);
     const d=camera.position.distanceTo(center);
     if(o.visible&&d>1.65&&b.radius*o.matrixWorld.getMaxScaleOnAxis()*camera.projectionMatrix.elements[5]*renderer.domElement.height/d<[10,6,3][tier]){
       hidden.push(o);o.visible=false;
     }
   }
   try{renderer.render(scene,camera)}finally{
     for(const {o,high} of variants)o.geometry=high;
     for(const o of hidden)o.visible=true;
   }
 }
 signal.addEventListener('abort',()=>{for(const {low} of variants)low.dispose()},{once:true});
 return {load,register,render,level,stats:()=>[indices.size,variants.length,tiny.length]};
}
