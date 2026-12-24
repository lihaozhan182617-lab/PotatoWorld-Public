import {profile,works} from '../portfolio.js';
import {album} from '../album.js';
import {coverFor} from '../books/catalog.js';

function about(el,{load,save}){
 const fallback=profile.bio;
 el.innerHTML=`<section class="profile"><small>PERSONAL SPACE　/　01</small>
 <h1>${profile.name||'窗边的创作者'}</h1><textarea aria-label="个人简介" spellcheck="false"></textarea>
 <div class="chips"><span>日系漫画</span><span>Blender 建模</span><span>Three.js</span><span>交互设计</span></div>
 <h3>创作经历</h3><p>搭建独立的 3D 书籍馆，将不同开本和装订方式做成可翻转的书。</p>
 <p>从 Blender 房间布置到网页交互，把藏书、音乐和桌面设备放进同一个空间。</p>
 <small>点击简介可编辑，自动保存在本机</small></section>`;
 const bio=el.querySelector('textarea');
 bio.value=load('bio',fallback);
 bio.oninput=()=>save('bio',bio.value);
}

function projects(el){

 el.innerHTML='<div class="works"></div>';
 for(const [image,title,tag,description,note] of works){
   const card=document.createElement('details');
   card.innerHTML=`<summary><img src="${import.meta.env.BASE_URL}mac/${image}.webp" alt="${title}"><h3>${title}</h3><small>${tag}</small></summary><p>${description}</p><p>${note}</p>`;
   card.ontoggle=()=>{
     if(card.open){
       for(const other of el.querySelectorAll('details'))if(other!==card)other.open=false;
       el.querySelector('.works').scrollTop=0;
     }
   };
   el.querySelector('.works').append(card);
 }
}

function books(el,{entries,load,save}){
 el.innerHTML=`<div class="split"><aside><input type="search" aria-label="搜索藏书" placeholder="搜索 ${entries.length} 本藏书"><div class="list"></div></aside>
 <section class="reading"><div class="info"><img alt=""><div><small></small><h2></h2><b></b><p></p></div></div>
 <h3>我的阅读记录</h3><div class="rating"></div><textarea aria-label="阅读感受" placeholder="记下一段阅读感受…"></textarea>
 <small>评分和感受仅保存在本机</small></section></div>`;
 const $=s=>el.querySelector(s);
 const list=$('.list'),input=$('input'),note=$('textarea'),rating=$('.rating');
 const records=load('reading',{});
 let current;
 function update(){
   const r=records[current.book.id] || {};
   for(const [i,b] of [...rating.children].entries()){
     b.classList.toggle('lit',i<r.stars);
     b.setAttribute('aria-pressed',String(i+1===r.stars));
   }
   for(const row of list.children){
     row.classList.toggle('selected',row.dataset.id===current.book.id);
     const summary=records[row.dataset.id];
     row.classList.toggle('marked',!!(summary?.stars||summary?.text));
   }
 }
 function edit(values){
   const id=current.book.id;
   records[id]={...records[id],...values};
   save('reading',records);update();
 }
 for(let i=1;i<=5;i++){
   const b=document.createElement('button');b.textContent='★';b.setAttribute('aria-label',i+' 星');
   b.onclick=()=>edit({stars:records[current.book.id]?.stars===i?0:i});rating.append(b);
 }
 note.oninput=()=>edit({text:note.value});
 function select(e){
   current=e;
   const {book,info}=e;
   $('img').src=coverFor(e);$('img').alt=book.title;
   $('small').textContent=info.layerLabel;$('h2').textContent=book.title;
   $('b').textContent=book.author;$('p').textContent=book.description;
   note.value=records[book.id]?.text || '';
   $('.reading').scrollTop=0;update();
 }
 function filter(){
   list.replaceChildren();
   const result=entries.filter(e=>(e.book.title+' '+e.book.author).includes(input.value.trim()));
   for(const e of result){
     const b=document.createElement('button');b.textContent=e.book.title;b.dataset.id=e.book.id;
     b.onclick=()=>select(e);list.append(b);
   }
   if(!result.length)list.textContent='没有匹配的书';
   if(result.length&&!result.includes(current))select(result[0]);else if(current)update();
 }
 input.oninput=filter;
 if(entries.length){filter();select(entries.find(e=>e.book.id==='book_003')||entries[0])}
 else el.textContent='暂无藏书';
}

function notes(el,{load,save}){
 const notes=load('notes',['窗边书房\n\n灵感清单\n· 给书架留一小段空白，摆放最近在读的书。\n· 试试把风铃和窗外的夜色联系起来。']);
 let selected=0;
 el.innerHTML=`<div class="split"><aside><button class="new">＋ 新建笔记</button><div class="list"></div></aside>
 <section class="pad"><div><small>自动保存到本机</small><button>删除</button></div><textarea aria-label="笔记正文" placeholder="第一行作为标题"></textarea></section></div>`;
 const list=el.querySelector('.list'),text=el.querySelector('textarea'),remove=el.querySelector('.pad button');
 function title(value){return value.split('\n')[0].trim().slice(0,25)||'新笔记'}
 function show(i){
   selected=i;text.value=notes[i];remove.textContent='删除';
   list.replaceChildren();
   notes.forEach((value,j)=>{
     const b=document.createElement('button');b.textContent=title(value);
     b.classList.toggle('selected',i===j);b.onclick=()=>show(j);list.append(b);
   });
 }
 text.oninput=()=>{
   notes[selected]=text.value;save('notes',notes);list.children[selected].textContent=title(text.value);
   remove.textContent='删除';
 };
 remove.onclick=()=>{
   if(remove.textContent==='删除'){remove.textContent='确认删除';return}
   notes.splice(selected,1);if(!notes.length)notes.push('');
   save('notes',notes);show(0);
 };
 el.querySelector('.new').onclick=()=>{notes.unshift('');save('notes',notes);show(0);text.focus()};
 show(0);
}

function settings(el,{prefs,configure}){
 el.innerHTML=`<section class="preferences"><h2>桌面与外观</h2>
 <h3>壁纸</h3><div class="swatches"><button data-wall="lake">暮色湖畔</button><button data-wall="dawn">清晨薄雾</button><button data-wall="night">星夜</button></div>
 <label>窗口主题<select aria-label="窗口主题"><option value="light">浅色</option><option value="dark">深色</option></select></label>
 <label>应用打开提示音<input type="checkbox" name="sound"></label>
 <small>设置仅影响这台虚拟电脑，自动保存在当前浏览器。</small></section>`;
 const theme=el.querySelector('select'),sound=el.querySelector('input');
 theme.value=prefs.theme;sound.checked=prefs.sound;
 theme.onchange=()=>configure({theme:theme.value});sound.onchange=()=>configure({sound:sound.checked});
 const walls=el.querySelectorAll('button');
 function sync(){for(const b of walls)b.setAttribute('aria-pressed',String(b.dataset.wall===prefs.wall))}
 for(const b of walls)b.onclick=()=>{configure({wall:b.dataset.wall});sync()};
 sync();
}
export const apps={album,about,projects,books,notes,settings};
