import {apps} from './apps.js';

const icons={
 about:['About Me','关于我','#80c7ff','#2765df','<circle cx="32" cy="32" r="24" fill="#164daa" opacity=".48"/><circle cx="32" cy="25" r="10"/><path d="M14 46a20 20 0 0 1 36 0q-18 19-36 0"/>'],
 projects:['Projects','作品集','#9eedfb','#1997dc','<path d="M7 18q0-4 4-4h14l6 6h22q4 0 4 4v24H7Z" fill="#1079bb"/><rect x="12" y="22" width="41" height="22" rx="2"/><path d="M6 28h52l-3 21q0 3-4 3H13q-4 0-4-3Z" fill="#c6f5ff"/><path d="M28 38h9v7h-9z" fill="#319ae0"/>'],
 books:['Books','阅读','#ffc05e','#f35523','<path d="M9 16q11-5 21 3v32q-9-7-21-4zm46 0q-11-5-21 3v32q10-7 21-4z"/><path d="M42 15v15l4-4 4 3V14Z" fill="#ffcea2"/>'],
 notes:['Notes','笔记','#fff','#efe9dc','<path d="M0 0h64v19H0Z" fill="#ffbe32"/><path d="M7 29h50M7 39h50M7 49h50" stroke="#c6c1b4" stroke-width="2"/><path d="M16 20v44" stroke="#efa79a"/>'],
 album:['Photos','相册','#ff9e7c','#834bcc','<rect x="10" y="14" width="44" height="36" rx="6"/><circle cx="22" cy="25" r="5" fill="#efa846"/><path d="M13 46L25 33L31 39L41 26L52 46Z" fill="#598ccf"/>'],
 settings:['Settings','设置','#c6d3e3','#65768e','<g stroke="white" stroke-width="4" stroke-linecap="round"><path d="M12 18h40M12 32h40M12 46h40"/><g fill="#59677e"><circle cx="25" cy="18" r="5"/><circle cx="42" cy="32" r="5"/><circle cx="21" cy="46" r="5"/></g></g>']
};
function icon(id,prefix){
 const [,,a,b,path]=icons[id];
 return `<svg viewBox="0 0 64 64" fill="white" aria-hidden="true"><linearGradient id="${prefix}-${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect width="64" height="64" fill="url(#${prefix}-${id})"/>${path}</svg>`;
}
export function desktop(root,entries){
 const ids=Object.keys(icons);
 const shortcuts=prefix=>ids.map(id=>`<button data-app="${id}" aria-label="${icons[id][0]}">${icon(id,prefix)}<span>${icons[id][0]}</span></button>`).join('');
 root.innerHTML=`
 <div class="wall"></div>
 <header><svg viewBox="0 0 32 24" width="24" height="20" fill="currentColor"><path d="M1 22 13 3l7 11 4-6 8 14H22L13 10l-7 12z"/></svg>
 <strong>书房</strong><button class="reveal">显示桌面</button><i></i><button class="sound"></button><time></time></header>
 <section class="shortcuts">${shortcuts('desk')}</section>
 <div class="windows"></div>
 <nav class="dock" aria-label="Dock">${shortcuts('dock')}</nav>
 <output class="warning" hidden>本地保存失败，请复制重要内容。</output>`;
 const $=s=>root.querySelector(s);
 const windows=new Map();
 let top=1,clock,audio;
 const key='room33.mac.';
 function load(id,fallback){
   try{return JSON.parse(localStorage.getItem(key+id))??fallback}catch{return fallback}
 }
 function save(id,value){
   try{localStorage.setItem(key+id,JSON.stringify(value))}
   catch{$('.warning').hidden=false}
 }
 const prefs=load('prefs',{theme:'light',wall:'lake',sound:false});
 function apply(){
   root.dataset.theme=prefs.theme;
   root.dataset.wall=prefs.wall;
   $('.sound').textContent=prefs.sound?'声音 · 开':'静音';
   const toggle=$('[name=sound]');
   if(toggle)toggle.checked=prefs.sound;
 }
 function chime(){
   if(!prefs.sound || !window.AudioContext)return;
   audio??=new AudioContext();
   if(audio.state==='suspended')audio.resume();
   const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
   osc.frequency.value=622;gain.gain.setValueAtTime(.036,now);
   gain.gain.exponentialRampToValueAtTime(.0001,now+.16);
   osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+.17);
 }
 function configure(patch){
   Object.assign(prefs,patch);save('prefs',prefs);apply();chime();
 }
 $('.sound').onclick=()=>configure({sound:!prefs.sound});
 function refresh(){
   const visible=[...windows.values()].filter(w=>!w.hidden);
   const active=visible.sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];
   $('header strong').textContent=active?icons[active.dataset.window][0]:'书房';
   for(const [id,w] of windows)w.classList.toggle('active',active===w);
   for(const b of root.querySelectorAll('.dock button'))b.classList.toggle('running',windows.has(b.dataset.app));
 }
 function raise(w){
   w.hidden=false;w.style.zIndex=++top;refresh();
 }
 function place(w,x,y){
   w.style.left=Math.max(6,Math.min(root.clientWidth-w.offsetWidth-6,x))+'px';
   w.style.top=Math.max(40,Math.min(root.clientHeight-w.offsetHeight-82,y))+'px';
 }
 function open(id){
   chime();
   if(windows.has(id))return raise(windows.get(id));
   const w=document.createElement('article');
   w.dataset.window=id;
   w.setAttribute('aria-label',icons[id][0]);
   w.innerHTML=`<div class="bar"><button aria-label="关闭" title="关闭">×</button><button aria-label="最小化" title="最小化">−</button><button aria-label="切换大小" title="切换大小">+</button><strong>${icons[id][0]}　/　${icons[id][1]}</strong></div><section class="content"></section>`;
   const bar=w.firstElementChild;
   const [close,min,zoom]=bar.querySelectorAll('button');
   close.onclick=()=>{windows.delete(id);w.remove();refresh()};
   min.onclick=()=>{w.hidden=true;refresh()};
   zoom.onclick=()=>w.classList.toggle('large');
   w.onpointerdown=()=>raise(w);
   w.onfocusin=()=>{if(!w.classList.contains('active'))raise(w)};
   let drag=null;
   bar.onpointerdown=e=>{
     if(e.target.closest('button')||w.classList.contains('large'))return;
     const r=root.getBoundingClientRect();
     drag={x:e.clientX,y:e.clientY,l:w.offsetLeft,t:w.offsetTop,scale:root.clientWidth/r.width};
     bar.setPointerCapture(e.pointerId);
   };
   bar.onpointermove=e=>{
     if(drag)place(w,drag.l+(e.clientX-drag.x)*drag.scale,drag.t+(e.clientY-drag.y)*drag.scale);
   };
   bar.onlostpointercapture=()=>{drag=null};
   $('.windows').append(w);
   const offset=(windows.size%4)*20;
   place(w,(root.clientWidth-w.offsetWidth)/2+offset-18,(root.clientHeight-w.offsetHeight)/2-35+offset*.65);
   windows.set(id,w);
   apps[id](w.lastElementChild,{load,save,entries,prefs,configure});
   raise(w);
 }
 for(const b of root.querySelectorAll('[data-app]'))b.onclick=()=>open(b.dataset.app);
 $('.reveal').onclick=()=>{windows.forEach(w=>w.hidden=true);refresh()};
 function tick(){
   $('time').textContent=new Date().toLocaleString('zh-CN',{month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false});
 }
 return {
   start(){apply();tick();clock=setInterval(tick,15000)},
   stop(){
     clearInterval(clock);audio?.close();audio=null;
     windows.clear();$('.windows').replaceChildren();top=1;refresh();
   }
 };
}
