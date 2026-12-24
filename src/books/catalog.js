import * as T from 'three';
import slots from './slots.json';
import { createBookObject, loadBookTextures } from './books.js';

export const labels = {lower:'床头书架 · 下层',upper:'床头书架 · 上层',rock:'右墙 · 岩台'};
const series = {
 '剑风传奇':['三浦建太郎','格斯背负巨剑，在战火、野心与命运之间寻找自己的道路。'],
 '冰海战记':['幸村诚','少年托尔芬从北海的战场出发，追寻一个远离战争的地方。'],
 '浪客行':['井上雄彦','从新免武藏到宫本武藏，笔锋追随旅途，也记录剑客对强大的追问。'],
 '杀戮都市':['奥浩哉','一间公寓、一颗黑球。陌生人在一次次任务里重新衡量生命的价值。'],
 '20世纪少年':['浦泽直树','儿时秘密基地里的预言书，多年后竟与接连发生的事件重合。'],
 '人类简史':['尤瓦尔·赫拉利','从共同想象到庞大社会，追溯人类如何组织起彼此的生活。'],
 '枪炮、病菌与钢铁':['贾雷德·戴蒙德','从农业、地理和疾病入手，讨论不同大陆的历史路径。'],
 '金字塔原理':['芭芭拉·明托','先说结论，再组织支撑它的理由。一本关于思考与表达的书。'],
 '纳瓦尔宝典':['埃里克·乔根森 编','关于财富、判断力与幸福的访谈和思考。'],
 '认知觉醒':['周岭','从注意力、学习与行动出发，观察习惯如何形成。'],
 '郁闷的中国人':['梁晓声','从日常生活里的种种感受，观察社会变化与个人处境。'],
 '穷爸爸富爸爸':['罗伯特·清崎','两种家庭教育视角，讲述人们对收入、资产和工作的不同认识。']
};
export async function bindBooks(model, catalog, anisotropy) {
 const bySlot = new Map(catalog.books.map(b=>[b.slot,b]));
 const nodes = new Map();
 model.traverse(o=>{if(o.userData.readerId)nodes.set(o.userData.readerId,o)});
 const entries = [];
 const loader = new T.TextureLoader();
 for(const slot of [...slots,...(catalog.extraSlots || [])]){
   const custom=bySlot.get(slot.id);
   let group=nodes.get(slot.id);
   if(!group && slot.position){
     group=new T.Group();group.position.fromArray(slot.position);
     group.rotation.y=slot.yaw || 0;model.add(group);
   }
   if(!group)throw Error('书位不存在 '+slot.id);
   if(custom?.hidden || (slot.position && !custom)){group.visible=false;continue}
   const [title,num]=slot.id.split(' · ');
   const [author,description]=series[title] || ['',''];
   const book={id:slot.id,title:num?title+' '+Number(num):title,author,description,...custom};
   let sign=slot.sign;
   if(custom?.replace || slot.position){
     const textures=await loadBookTextures(book,loader,anisotropy,console.warn);
     const {mesh,jp}=createBookObject(book,textures);
     for(const child of group.children)child.visible=false;
     mesh.rotation.y=-Math.PI/2;
     group.add(mesh);sign=jp?-1:1;
   }
   group.updateWorldMatrix(true,true);
   const meshes=[];
   group.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});
   const box=new T.Box3();
   for(const m of meshes)box.expandByObject(m);
   const size=box.getSize(new T.Vector3());
   const depth=slot.side==='rock'?size.x:size.z;
   const thick=slot.side==='rock'?size.z:size.x;
   const info={layerLabel:labels[slot.side],dims:[depth,size.y,thick].map(v=>Math.round(v*1000)).join(' × ')+' mm'};
   entries.push({group,meshes,info,book,slot,sign,height:size.y,depth,
     base:group.position.clone(),rotation:group.quaternion.clone(),pull:0,sel:0});
 }
 return entries;
}

// The jacket atlas contains flaps, spine and both covers. Crop only on demand.
export function coverFor(e) {
 if(e.book.cover)return e.book.cover;
 const image=e.meshes.find(m=>m.material.name===e.slot.material)?.material.map?.image;
 if(!image)return '';
 const [x,y,u,v]=e.slot.rect;
 const c=document.createElement('canvas');
 c.width=Math.round(image.width*(u-x));c.height=Math.round(image.height*(v-y));
 c.getContext('2d').drawImage(image,x*image.width,(1-v)*image.height,c.width,c.height,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.93);
}
