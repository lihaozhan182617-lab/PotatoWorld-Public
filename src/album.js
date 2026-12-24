import * as T from 'three';
const key='room33-selfies-v1';
export function photos(){
 try{return JSON.parse(localStorage.getItem(key))||[]}catch{return []}
}
function store(list){
 localStorage.setItem(key,JSON.stringify(list));
 window.dispatchEvent(new Event('room-photos'));
}
export function addPhoto(canvas){
 const list=photos();
 if(list.length>=18)throw Error('相册已满，请先在电脑里删除照片');
 list.unshift({id:Date.now(),src:canvas.toDataURL('image/jpeg',.9),pin:!list.length});
 store(list);
}
export function album(el){
 const list=photos();
 el.innerHTML='<div style="padding:22px"><h2>个人相册　'+list.length+' / 18</h2><p>在镜前拍照，或在校园按 P 后按 B 保存。照片保存在此浏览器中。</p><div class="prints"></div></div>';
 const prints=el.querySelector('.prints');
 prints.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(174px,1fr));gap:14px';
 for(const photo of list){
   const card=document.createElement('div');
   card.style.cssText='background:var(--side);border-radius:12px;padding:10px';
   card.innerHTML='<img style="width:100%;border-radius:6px" alt="土豆自拍"><small></small><p style="display:flex;gap:14px;color:var(--blue)"><button></button><a style="color:inherit" download="potato.jpg">下载</a><button>删除</button></p>';
   card.querySelector('img').src=card.querySelector('a').href=photo.src;
   card.querySelector('small').textContent=new Date(photo.id).toLocaleString();
   const [pin,del]=card.querySelectorAll('button');
   pin.textContent=photo.pin?'取下':'贴到镜框';
   function save(next){try{store(next);album(el)}catch{pin.textContent='保存失败'}}
   pin.onclick=()=>save(list.map(p=>({...p,pin:p===photo&&!p.pin})));
   del.onclick=()=>{if(del.textContent==='确认删除')save(list.filter(p=>p!==photo));else del.textContent='确认删除'};
   prints.append(card);
 }
}
export function pinPhoto(scene,draw,signal){
 const print=new T.Mesh(new T.PlaneGeometry(.121,.121),new T.MeshBasicMaterial());
 print.position.set(-1.708,1.077,3.29);print.rotation.y=Math.PI/2;
 scene.add(print);
 let version=0;
 function refresh(){
   const v=++version;
   print.visible=false;print.material.map?.dispose();print.material.map=null;
   const item=photos().find(p=>p.pin);
   if(item)new T.TextureLoader().load(item.src,texture=>{
     if(v!==version){texture.dispose();return}
     texture.colorSpace=T.SRGBColorSpace;print.material.map=texture;print.material.needsUpdate=true;print.visible=true;draw();
   });
   draw();
 }
 refresh();window.addEventListener('room-photos',refresh,{signal});
 signal.addEventListener('abort',()=>version++,{once:true});
}
