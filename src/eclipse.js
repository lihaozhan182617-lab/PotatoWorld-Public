import './eclipse.css';

const key='room33-eclipse-v1';
export function hasDivineForm(){
 try{return localStorage.getItem(key)==='divine'}catch{return false}
}

export function createEclipse(signal,draw){
 const el=document.createElement('dialog');
 el.id='eclipse';
 el.setAttribute('aria-labelledby','eclipse-title');
 el.setAttribute('aria-describedby','eclipse-line');
 el.innerHTML=`
 <div class="e-scene" aria-hidden="true">
   <div class="e-sun"></div>
   <svg viewBox="0 0 1200 360" preserveAspectRatio="none">
     <path fill="#641c24" d="M0 47 67 83 88 74 167 122 242 114 279 147 364 164 411 159 578 230 759 156 836 167 943 121 996 126 1076 88 1108 99 1200 55V360H0Z"/>
     <path fill="#32131c" d="M0 145 91 117 134 139 253 168 289 209 444 179 585 228 734 185 954 194 1090 125 1200 153V360H0Z"/>
     <path fill="#100d14" d="M0 174 195 250 394 202 600 190 806 202 1005 250 1200 165V360H0Z"/>
   </svg>
   <div class="e-family"><i></i><i></i><i></i><i></i><i></i></div>
 </div>
 <div class="e-text">
   <span>窗边书房　／　隐秘手记</span>
   <h2 id="eclipse-title"></h2>
   <p id="eclipse-line"></p>
   <div class="e-options"><button type="button" autofocus></button><button type="button"></button></div>
 </div>`;
 document.body.append(el);
 const [back,accept]=el.querySelectorAll('button');
 const pages={
   choice:['蚀之刻','最后一口甜点化开，太阳暗了下来。隔着暮色，你听见家人在喊你回家。','和家人回去','献祭家族，换取力量'],
   confirm:['献祭之誓','献祭整个土豆家族，换取神土豆之力。进入学校地图时，你将能高速飞行、撞碎地形。选择会保存在此浏览器，无法在游戏内撤销。','放弃献祭','确认献祭'],
   home:['灯还亮着','你握住了家人的手。回到书房后，轻触空盘，仍可再次听见召唤。','回到书房'],
   divine:['神土豆','日轮重新燃起。身后，再也没有喊你回家的声音。神土豆形态已解锁，仅在学校地图生效。','回到书房'],
   error:['誓约未成','浏览器无法保存选择。家人仍在你身边，允许网站存储后可再试。','回到书房']
 };
 function page(id){
   const [title,line,left,right]=pages[id];
   el.dataset.step=id;
   el.querySelector('h2').textContent=title;
   el.querySelector('p').textContent=line;
   back.textContent=left;accept.hidden=!right;accept.textContent=right||'';
   if(el.open)back.focus({preventScroll:true});
 }
 function close(){el.close();draw()}
 back.onclick=()=>{
   if(['choice','confirm'].includes(el.dataset.step))page('home');
   else close();
 };
 accept.onclick=()=>{
   if(el.dataset.step==='choice'){page('confirm');return}
   if(el.dataset.step!=='confirm')return;
   try{localStorage.setItem(key,'divine')}catch{page('error');return}
   page(hasDivineForm()?'divine':'error');
 };
 el.oncancel=e=>{e.preventDefault();close()};
 signal.addEventListener('abort',()=>{el.close();el.remove()},{once:true});
 return {
   get open(){return el.open},
   show(){
     if(el.open)return;
     page(hasDivineForm()?'divine':'choice');
     el.showModal();draw();
   }
 };
}
