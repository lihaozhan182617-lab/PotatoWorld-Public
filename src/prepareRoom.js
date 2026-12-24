import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Only batch decorative meshes. Book groups and raycast targets keep their own transforms.
function batch(model,book=false){
 const groups=new Map();
 model.updateMatrixWorld(true);
 model.traverseVisible(o=>{
   if(!o.isMesh)return;
   if(!book&&!/^实木地板|^(圈记|插孔|门侧|顶收边|纸层|画框|日历纸|纸胶带|压纹|笔具|压印数字|打孔压圈|螺旋装订|列线|栏头|行线|记录横线|铅笔浮雕|踢脚线|铁环|背扣|固定环|顶线|墙托|嵌线|纸胶)/.test(o.name))return;
   if(o.children.length||o.material.transparent)return;
   const g=o.geometry;
   const key=[o.material.uuid,!!g.index,...Object.keys(g.attributes).sort()].join('/');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
 });
 const inverse=model.matrixWorld.clone().invert();
 for(const list of groups.values()){
   if(list.length<2)continue;
   const parts=list.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));
   const geometry=mergeGeometries(parts);
   parts.forEach(p=>p.dispose());
   if(!geometry)continue;
   const mesh=new T.Mesh(geometry,list[0].material);
   mesh.name='静态细节 · '+list[0].name;
   for(const o of list)o.removeFromParent();
   model.add(mesh);
 }
}

export function prepareRoom(model){
 batch(model);
 for(const child of model.children)if(child.userData.readerId)batch(child,true);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'rgba(29,18,27,.52)');
 fade.addColorStop(.62,'rgba(29,18,27,.28)');
 fade.addColorStop(1,'rgba(29,18,27,0)');
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
 const plane=new T.PlaneGeometry(1,1);
 for(const obj of [...model.children]){
   if(!/岩桌.*(右岩|左前)|小鬼.*柜|双面床|垃圾桶|白鞋/.test(obj.name))continue;
   const box=new T.Box3().setFromObject(obj);
   if(box.min.y>.06||box.isEmpty())continue;
   const size=box.getSize(new T.Vector3());
   const shadow=new T.Mesh(plane,mat);
   box.getCenter(shadow.position);shadow.position.y=.002;
   shadow.scale.set(size.x*1.65,size.z*1.55,1);
   shadow.rotation.x=-Math.PI/2;shadow.raycast=()=>{};
   model.add(shadow);
 }
}
