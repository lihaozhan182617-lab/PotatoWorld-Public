import * as T from 'three';
import {addPhoto,pinPhoto} from './album.js';
import {outfit} from './outfit.js';
import './closet.css';

const tools=[
 ['衣服','coat','无 水手服 西装 卫衣 武士服 睡衣'],
 ['帽子','hat','无 贝雷帽 草帽 武士兜 交通锥 煎蛋 瓶盖帽 蛋糕帽 鼠耳 奶龙头套 大狗面具'],
 ['眼镜','glasses','无 黑墨镜 像素墨镜 学者圆镜 摇滚镜 赛博目镜'],
 ['耳机','phones','无 头戴耳机 猫耳耳机 复古耳机'],
 ['表情','face','微笑 害羞 眨眼 哭泣 生气 大笑 惊讶 坏笑 面瘫'],
 ['眼睛','eye','原样 星星眼 爱心眼 眯眯眼'],
 ['背饰','back','无 天使翼 恶魔翼 小书包 武士刀 喷气包 气球束'],
 ['飞行特效','trail','无 樱花 像素 彩虹 星星 气泡 火焰 速度线'],
 ['体型','shape','原样 圆滚滚 细长 扁扁'],
 ['大小','size','标准 迷你 放大'],
 ['动作','pose','自然 挥手 歪头 跳舞 转圈 蹦跳'],
 ['变身','form','原样 发芽 烤土豆 薯条 黄金 机械 马赛克 幽灵'],
 ['随机造型'],['自拍'],['保存造型'],['恢复默认']
];
const rewards={
 '瓶盖帽':['喝过三种饮料','可乐','芬达','雪碧'],'蛋糕帽':['吃完甜品','cake'],'气球束':['戳破五组气球','chair'],
 '摇滚镜':['弹奏电锯吉他','guitar'],'奶龙头套':['听完奶龙大笑','laugh'],'大狗面具':['播放完大狗动画','dog'],
 '鼠耳':['看完抢烟剧情','chase'],'学者圆镜':['打开书籍详情','book'],'复古耳机':['播放本地音乐','beat']
};
const categories=tools.slice(0,12).map(([title,id,items])=>({title,id,items:items.split(' ')}));
const defaults=Object.fromEntries(categories.map(c=>[c.id,c.items[0]]));
const storage='room33-look-v1';
function read(){
 const s={...defaults};
 try{
   const data=JSON.parse(localStorage.getItem(storage));
   for(const {id,items} of categories)if(items.includes(data?.[id]))s[id]=data[id];
 }catch{}
 return s;
}
// 20-pixel silhouettes shared by the physical toolbar and the dialog.
function icon(i){
 const c=document.createElement('canvas');c.width=c.height=20;
 const g=c.getContext('2d'),ink='#1b1e33',white='#fffbed',red='#d64a42',blue='#36748f',gold='#efad32',green='#318468';
 const r=(x,y,w,h,color=ink)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const dot=(x,y,color=ink)=>r(x,y,2,2,color);
 const frame=(x,y,w,h,col)=>{r(x,y,w,h);r(x+1,y+1,w-2,h-2,col)};
 const path=(d,col)=>{const p=new Path2D(d);g.fillStyle=col;g.fill(p);g.strokeStyle=ink;g.lineWidth=1.35;g.stroke(p)};
 if(i===0){path('M2 5L7 3Q10 8 13 3L18 5V10H15V17H5V10H2Z',blue);r(7,9,6,2,white)}
 if(i===1){frame(5,4,10,9,gold);r(5,10,10,2,red);frame(1,12,18,3,gold)}
 if(i===2){r(1,6,18,2);for(let x of [2,11]){frame(x,7,7,6,ink);dot(x+1,8,white)}}
 if(i===3){path('M3 12V9A7 7 0 0 1 17 9V12H15V9A5 5 0 0 0 5 9V12Z',ink);for(let x of [2,13])frame(x,10,5,7,green)}
 if(i===4){frame(3,3,14,14,gold);dot(6,7);dot(12,7);r(7,13,6,1);dot(5,11);dot(13,11)}
 if(i===5){path('M1 10Q10 -2 19 10Q10 22 1 10Z',white);frame(7,6,6,8,blue);dot(8,7,white)}
 if(i===6){frame(7,2,6,5,white);frame(4,5,12,13,red);frame(6,11,8,5,gold)}
 if(i===7){path('M11 2L13 8L19 10L13 12L11 18L9 12L3 10L9 8Z',gold);dot(3,3);dot(16,16)}
 if(i===8){path('M3 10Q4 2 10 3Q17 3 17 11Q17 17 10 17Q2 17 3 10Z','#be7845');dot(6,8);dot(12,8);r(8,12,4,1)}
 if(i===9){frame(6,1,8,18,gold);for(let j=4;j<18;j+=3)r(6,j,j%2?5:3,1)}
 if(i===10){frame(8,2,5,5,gold);r(8,7,4,6,blue);r(3,8,6,2);r(12,6,5,2);dot(16,4);r(6,13,3,5);r(11,13,3,3);r(14,15,3,2)}
 if(i===11){path('M3 15L12 6L15 9L6 18Z',blue);path('M13 1L15 5L19 6L15 8L13 13L11 8L6 6L11 5Z',gold)}
 if(i===12){frame(3,3,14,14,white);for(const [x,y] of [[5,5],[13,5],[9,9],[5,13],[13,13]])dot(x,y,red)}
 if(i===13){frame(6,3,7,4,ink);frame(2,6,16,11,blue);frame(7,8,7,7,ink);dot(8,9,white);dot(3,7,red)}
 if(i===14){frame(3,2,14,16,blue);frame(6,2,8,6,white);r(11,3,2,4);frame(5,11,10,7,white);r(7,13,6,1)}
 if(i===15){path('M2 12L11 3L18 10L11 17H7Z','#f38c96');path('M2 12L7 7L14 14L11 17H7Z',white);r(11,17,8,1)}
 return c;
}
export function closet({life,potato,scene,signal,draw,resetColor}){
 const state=read(),wear=outfit(potato);
 const icons=tools.map((_,i)=>icon(i));
 const bars=document.createElement('canvas');bars.width=104;bars.height=424;
 const g=bars.getContext('2d');g.imageSmoothingEnabled=false;
 icons.forEach((c,i)=>{
   const x=i%2*52,y=Math.floor(i/2)*53;
   for(const [d,color] of [[0,'#383638'],[1,'#fff9ec'],[4,'#e9e2d9']]){
     g.fillStyle=color;g.fillRect(x+d,y+d,52-2*d,53-2*d);
   }
   g.drawImage(c,x+6,y+6,40,40);
 });
 const map=new T.CanvasTexture(bars);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const panel=new T.Mesh(new T.PlaneGeometry(.1424,.580),new T.MeshBasicMaterial({map}));
 panel.rotation.y=Math.PI/2;panel.position.set(-1.710,1.898-308*1.05/768,3.38-65*.72/526);
 panel.name='镜框 · 造型工具';scene.add(panel);
 pinPhoto(scene,draw,signal);
 const dialog=document.createElement('dialog');dialog.id='closet';
 dialog.innerHTML='<header><b>小土豆　/　造型工具</b><button aria-label="关闭">×</button></header><nav></nav><canvas class="portrait" width="384" height="384"></canvas><div class="dial">背面<input type="range" min="-180" max="180" value="0" aria-label="旋转造型"><button>正面</button></div><fieldset></fieldset><output></output><footer><button>随机</button><button>自拍</button><button>保存</button><button>完成</button></footer>';
 document.body.append(dialog);
 const $=selector=>dialog.querySelector(selector);
 const hint=text=>$('output').textContent=text;
 const message=i=>i===3?'播放音乐自动戴上耳机，暂停恢复手动选择。':'实时试穿　·　刷新后保留已保存的造型';
 const unlocked=name=>!rewards[name]||rewards[name].slice(1).every(id=>life.has(id));
 let controller,returnLock=false,countdown=0,active=0;
 const buttons=icons.map((c,i)=>{
   const b=document.createElement('button');b.title=tools[i][0];b.setAttribute('aria-label',b.title);b.append(c);b.onclick=()=>show(i);$('nav').append(b);return b;
 });
 function save(){
   try{localStorage.setItem(storage,JSON.stringify(state));hint('已保存　·　下次进入自动穿戴')}
   catch{hint('本地存储不可用，造型仅在本次有效')}
 }
 function show(i){
   const area=$('fieldset');area.replaceChildren();
   const legend=document.createElement('legend');legend.textContent=tools[i][0];area.append(legend);
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   function option(text,click,selected=false){
     const b=document.createElement('button');b.textContent=text;b.onclick=click;b.setAttribute('aria-pressed',String(selected));area.append(b);return b;
   }
   if(i<12){
     active=i;hint(message(i));
     const {id,items}=categories[i];
     for(const name of items){
       const lock=!unlocked(name);
       const b=option((lock?'◇ ':'')+name,()=>{
         if(lock){hint('解锁条件　'+rewards[name][0]);return}
         state[id]=name;life.effect('dress');show(i);draw();
       },state[id]===name);
       if(lock){b.title=rewards[name][0];b.style.color='#767272'}
     }
   }else if(i===12){
     for(const {id,items} of categories){
       const choices=items.filter(unlocked);
       state[id]=choices[Math.floor(Math.random()*choices.length)];
     }
     life.effect('dress');show(active);hint('已随机搭配，可继续调整');draw();
   }else if(i===13){
     option('3 秒自拍',()=>{if(!countdown){countdown=performance.now()+3000;draw()}});
     option('选姿势',()=>show(10));hint('照片将保存到 MacBook → Photos');
   }else if(i===14){show(active);save()}
   else{
     option('恢复初始外观',()=>{Object.assign(state,defaults);resetColor();show(0);save();draw()});
     option('穿回已保存的造型',()=>{Object.assign(state,read());show(0);draw()});
     hint('恢复初始外观会同时重置身体颜色。');
   }
 }
 function open(i){
   if(!dialog.open){
     returnLock=!!controller?.walking();
     if(returnLock)controller.release();
     dialog.showModal();
   }
   show(i);draw();
 }
 function close(){
   countdown=0;dialog.close();if(returnLock)controller.lock();returnLock=false;draw();
 }
 $('header button').onclick=close;
 $('input').oninput=draw;
 $('.dial button').onclick=()=>{$('input').value='0';draw()};
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onkeydown=e=>e.stopPropagation();
 dialog.onclick=e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()};
 [...$('footer').children].forEach((b,i)=>b.onclick=[()=>show(12),()=>show(13),save,close][i]);
 const actions=tools.map(([title],i)=>({book:{title:'造型 · '+title},activate:()=>open(i)}));
 function select(x,y){
   if(x<13||x>=117||y<96||y>=520)return null;
   return actions[Math.floor((y-96)/53)*2+Math.floor((x-13)/52)];
 }
 // Reuse the room renderer; only the avatar layer is drawn into the portrait.
 const camera=new T.OrthographicCamera(-.16,.16,.16,-.16,.01,2);camera.layers.set(1);
 scene.children.filter(o=>o.isLight).forEach(l=>l.layers.enable(1));
 const canvas=$('.portrait'),ctx=canvas.getContext('2d'),n=canvas.width;
 const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace});
 const pixels=new Uint8Array(n*n*4),frame=ctx.createImageData(n,n);
 let last=-Infinity,countWake;
 function preview(renderer,now){
   if(!dialog.open||(!countdown&&now-last<54))return;
   last=now;
   const tall=['交通锥','蛋糕帽','武士兜'].includes(state.hat)||state.form==='发芽'||state.back==='气球束';
   const span=Math.max(.16,potato.scale.z*(state.back==='天使翼'||state.back==='恶魔翼'?.87:.60),potato.scale.y*(state.back==='气球束'?.86:tall?.765:.65));
   camera.zoom=.16/span;camera.updateProjectionMatrix();
   const angle=Number($('input').value)*Math.PI/180;
   const center=potato.position.clone();center.y+=tall?span*.31:.022;
   camera.position.set(Math.cos(angle),.02,Math.sin(angle)).applyAxisAngle(new T.Vector3(0,1,0),potato.rotation.y-(state.pose==='转圈'?now*.002:0)).add(center);
   camera.lookAt(center);
   const bg=scene.background,old=renderer.getRenderTarget();
   scene.background=new T.Color(0xbcd2dd);
   try{
     renderer.setRenderTarget(target);renderer.render(scene,camera);
     renderer.readRenderTargetPixels(target,0,0,n,n,pixels);
   }finally{renderer.setRenderTarget(old);scene.background=bg}
   for(let y=0;y<n;y++)frame.data.set(pixels.subarray(y*n*4,(y+1)*n*4),(n-1-y)*n*4);
   ctx.putImageData(frame,0,0);
   if(countdown){
     if(now<countdown){clearTimeout(countWake);countWake=setTimeout(draw,110);hint('看这里　'+Math.ceil((countdown-now)/1000)+' …')}
     else{
       countdown=0;
       try{addPhoto(canvas);hint('已保存到 MacBook 相册　·　Photos')}
       catch(e){hint(e.message.includes('相册')?e.message:'保存失败，请检查本地存储空间')}
     }
   }
 }
 signal.addEventListener('abort',()=>{clearTimeout(countWake);dialog.remove();wear.clear();target.dispose()},{once:true});
 return {state,select,preview,attach:walk=>controller=walk,get open(){return dialog.open},update(t){wear.update(state,life.listening,t)}};
}
