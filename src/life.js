import * as T from 'three';
import './life.css';

const labels={guitar:'拨动琴弦',cake:'甜品清盘',chair:'气球全破',dog:'大狗的节拍',laugh:'笑到最后',land:'落脚点',wave:'镜中的朋友',paint:'调色师',saw:'吓鼠一跳',pop:'午睡结束',beat:'小鸡乐队',可乐:'糖分超速',芬达:'橙色来客',雪碧:'泡泡航线',chase:'烟草大盗',book:'翻开一页'};
import {roomLighting} from './roomLighting.js';
export function roomLife({scene,model,camera,draw,signal}){
 const $=id=>document.getElementById(id);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const memory='room33-stamps-v1';
 const stamps=new Set(),legacy=[];
 try{for(const id of JSON.parse(localStorage.getItem(memory)||'[]'))if(Object.hasOwn(labels,id))stamps.add(id);else legacy.push(id)}catch{}
 const chapters=[
   ['照镜子与飞行',['land','wave','paint']],
   ['书桌与茶点',['book','cake','可乐','芬达','雪碧']],
   ['声音与节奏',['guitar','saw','beat','pop','chair']],
   ['房间里的伙伴',['dog','laugh','chase']]
 ];
 function show(){
   const clues={paint:'点镜框下方的色块，换一种肤色',guitar:'按住电锯上方的琴弦，左右扫弦',book:'点一下书脊抽书，再点一下翻开'};
   $('clues').textContent=Object.entries(clues).map(([id,line])=>stamps.has(id)?'✓ '+labels[id]:'◇ '+line).join('\n');
   const list=$('stampList');
   list.replaceChildren();
   for(const [name,ids] of chapters){
     const done=ids.filter(id=>stamps.has(id));
     const section=document.createElement('section');
     const heading=document.createElement('div');
     heading.textContent=name;
     const total=document.createElement('span');
     total.textContent=done.length+' / '+ids.length;
     heading.append(total);section.append(heading);
     if(done.length){
       const titles=document.createElement('p');
       titles.textContent=done.map(id=>labels[id]).join(' · ');
       section.append(titles);
     }
     list.append(section);
   }
   $('stampCount').textContent='房间手记　'+stamps.size+' / '+Object.keys(labels).length;
 }
 show();
 let timer;
 function earn(id){
   if(stamps.has(id)||!labels[id])return;
   stamps.add(id);show();
   try{localStorage.setItem(memory,JSON.stringify([...legacy,...stamps]))}catch{}
   clearTimeout(timer);
   $('stamp').textContent='✦　'+labels[id];$('stamp').hidden=false;
   timer=setTimeout(()=>$('stamp').hidden=true,2700);
 }
 const times={},until={};
 function effect(id){times[id]=performance.now();draw()}
 function drink(id){effect('sip');until[id]=performance.now()+20000;earn(id);draw()}
 const live=id=>until[id]>performance.now();
 const lighting=roomLighting({scene,model,draw,reduced,signal});
 const objects=model.children.filter(o=>/小鬼.*柜|书桌椅/.test(o.name)).map(o=>({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}));
 const sm=T.MathUtils.smoothstep;
 let wake,lastInput=performance.now();
 function resume(){
   const now=performance.now();
   if(now-lastInput>15000)draw();
   lastInput=now;
 }
 for(const type of ['pointermove','pointerdown','keydown','focus'])window.addEventListener(type,resume,{signal,passive:true});
 function update(now,mode,walk){
   clearTimeout(wake);
   const room=mode==='Exploration'||mode==='Focus';
   const {moving,fading}=lighting.update(now,room,camera);
   const {ambient,wet}=lighting;
   const t=now/1000;
   const elapsed=id=>(now-(times[id]??-Infinity))/1000;
   const pop=elapsed('pop');
   const buff=Object.keys(until).filter(live).map(id=>({可乐:'加速',雪碧:'泡泡',芬达:'橙色'}[id]+' '+Math.ceil((until[id]-now)/1000)+'s')).join('　');
   if($('buff').textContent!==buff)$('buff').textContent=buff;
   const listener=mode==='Exploration'?walk.body:camera.position;
   life.audio?.update(camera,ambient&&wet&&room&&!document.hidden,ambient&&mode==='Exploration'&&!document.hidden?walk.flying:0,ambient&&room&&!document.hidden?lighting.phase:null);
   if(room&&!reduced.matches){
     life.idle?.(t,listener,elapsed('saw'));
     for(const [i,{o,p,q,s}] of objects.entries()){
       o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);
       if(o.name.includes('书桌椅')){
         const h=.008*Math.sin(t*2.5)+.065*Math.sin(Math.min(pop,1)*26)*(1-sm(pop,0,1));
         o.scale.y*=1+h;o.position.y+=.358*h;
       }else{
         const twitch=Math.sin(Math.PI*sm((t+7*i)%19,2,3.6));
         o.rotateY(.065*twitch);o.position.y+=.009*twitch;
       }
     }
   }
   const dormant=mode==='Focus'&&now-lastInput>15000&&!wet&&!life.listening;
   const performing=life.pals?.update(now,dormant);
   const animate=elapsed("dress")<1.5||elapsed("sip")<1.1||elapsed("bite")<1.5||performing||fading||pop<1||elapsed('saw')<1||elapsed('string')<.7||elapsed('wave')<1.6||elapsed('face')<1.6;
   const idle=!reduced.matches&&(walk.third||life.listening||moving||life.pals?.inView)&&!dormant;
   if(room&&!document.hidden&&(animate||idle||buff))wake=setTimeout(draw,animate?33:idle?(walk.third?50:wet||life.listening?125:240):250);
 }
 document.addEventListener('visibilitychange',draw,{signal});
 signal.addEventListener('abort',()=>{clearTimeout(timer);clearTimeout(wake)},{once:true});
 const life={lighting,has:id=>stamps.has(id),listening:false,update,drink,earn,effect,times,get boost(){return live('可乐')},get orange(){return live('芬达')},get bubbles(){return live('雪碧')}};
 return life;
}
