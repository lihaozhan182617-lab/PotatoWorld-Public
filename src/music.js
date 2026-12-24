import './music.css';

const fmt=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const modes=['列表循环','单曲循环','随机播放'];
function openStore(){
 return new Promise((resolve,reject)=>{
   const request=indexedDB.open('night-study-music',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
 });
}
// Embedded JPEG/PNG front cover in ID3, without loading the entire song into memory.
async function cover(file){
 const data=new Uint8Array(await file.slice(0,10).arrayBuffer());
 if(String.fromCharCode(...data.slice(0,3))!=='ID3')return;
 const size=data.slice(6).reduce((n,b)=>128*n+b,0);
 const a=new Uint8Array(await file.slice(10,10+Math.min(size,5000000)).arrayBuffer());
 for(let i=0;i+8<a.length;i++){
   if(a[i]===255&&a[i+1]===216&&a[i+2]===255)return new Blob([a.slice(i)],{type:'image/jpeg'});
   if(a[i]===137&&a[i+1]===80&&a[i+2]===78&&a[i+3]===71)return new Blob([a.slice(i)],{type:'image/png'});
 }
}
export function music(signal,exit,stage,onMusic){
 const mini=document.getElementById("miniTrack");
 const panel=document.createElement('dialog');
 panel.id='music';
 panel.innerHTML=`<div class="turntable">
 <header><b>夜の音　/　ROOM FM</b><button id="backMusic">← 返回房间</button></header>
 <main><section><div class="sleeve"><div class="disc"><div id="art">夜</div></div></div>
 <canvas id="bars" width="560" height="60"></canvas>
 <h2 id="song">窗边的唱片机</h2>
 <div class="timeline"><time id="elapsed">0:00</time><input type="range" min="0" max="1000" value="0" id="seek" aria-label="播放进度"><time id="duration">0:00</time></div>
 <div class="controls"><button id="prevTrack" title="上一首">◀◀</button><button id="toggleTrack">播放</button><button id="nextTrack" title="下一首">▶▶</button></div>
 <div class="timeline"><button id="order">列表循环</button>音量 <input id="volume" aria-label="音量" type="range" value="64"></div></section>
 <aside><div class="listhead"><strong>本地唱片 <small id="count"></small></strong><button id="importTrack">＋ 导入音乐</button><input hidden type="file" accept="audio/*,.flac,.m4a,.ogg" multiple></div>
 <div id="tracks"></div><footer id="musicTip">拖入音频文件，音乐仅保存在此浏览器</footer></aside></main></div>`;
 document.body.append(panel);
 const $=id=>panel.querySelector('#'+id),input=panel.querySelector('[type=file]');
 const audio=new Audio(),list=[];
 audio.volume=.64;
 let db,current,url,art,order=0,ctx,analyser,frame,samples,disposed=false;
 const tip=msg=>$('musicTip').textContent=msg;
 const store=openStore().then(database=>{
   db=database;
   db.onversionchange=()=>db.close();
   return new Promise((resolve,reject)=>{
     const r=db.transaction('tracks').objectStore('tracks').getAll();
     r.onsuccess=()=>{
       if(disposed){db.close();resolve();return}
       list.push(...r.result.sort((a,b)=>a.added-b.added));
       if(list.length)select(list[0],false);else render();
       resolve();
     };
     r.onerror=()=>reject(r.error);
   });
 }).catch(()=>tip('本地存储不可用，当前仅临时播放'));
 function save(op,value){
   if(!db)return;
   try{
     const tx=db.transaction('tracks','readwrite');
     tx.objectStore('tracks')[op](value);
     tx.onabort=()=>tip('存储空间不足或不可用，本次更改未保存');
   }catch{tip('本次更改未保存，请检查浏览器存储权限')}
 }
 function render(){
   $('count').textContent=String(list.length).padStart(2,'0');
   $('tracks').replaceChildren();
   $('tracks').classList.toggle('empty',!list.length);
   if(!list.length)$('tracks').textContent='把喜欢的歌拖到这里';
   list.forEach((track,i)=>{
     const row=document.createElement('div'),button=document.createElement('button'),del=document.createElement('button');
     row.className=track===current?'selected':'';
     button.textContent=String(i+1).padStart(2,'0')+'　'+track.title;
     button.title=track.title;button.onclick=()=>select(track,true);
     del.textContent='×';del.title='从歌单移除';
     del.onclick=()=>{
       list.splice(i,1);save('delete',track.id);
       if(current===track)select(list[i]||list[0],!audio.paused);
       else render();
     };
     row.append(button,del);$('tracks').append(row);
   });
 }
 async function add(files){
   await store;
   let first;
   for(const file of files){
     if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|m4a|ogg|flac|aac|opus)$/i.test(file.name))continue;
     const id=[file.name,file.size,file.lastModified].join('-');
     if(list.some(t=>t.id===id))continue;
     const track={file,id,title:file.name.replace(/\.[^.]+$/,''),added:Date.now()+list.length/10000};
     list.push(track);first??=track;save('put',track);
   }
   if(!first)return tip('请选择新的音频文件，重复曲目会自动跳过');
   if(!current)select(first,true);else render();
 }
 function visual(){
   cancelAnimationFrame(frame);
   if(!panel.open||!analyser||audio.paused)return;
   const g=$('bars').getContext('2d');
   analyser.getByteFrequencyData(samples);g.clearRect(0,0,560,60);
   for(let i=0;i<70;i++){
     const h=2+samples[Math.floor(1+i*i/24)]*.21;
     g.fillStyle=i<32?'#f6b889':'#84c9c9';g.fillRect(i*8,30-h/2,4,h);
   }
   frame=requestAnimationFrame(visual);
 }
 function play(){
   if(!current)return input.click();
   if(!ctx&&window.AudioContext){
     const {ctx:shared,output}=stage.music();ctx=shared;
     analyser=ctx.createAnalyser();analyser.fftSize=512;
     samples=new Uint8Array(analyser.frequencyBinCount);
     ctx.createMediaElementSource(audio).connect(analyser).connect(output);
   }
   ctx?.resume().catch(()=>{});
   audio.play().catch(e=>{if(e.name!=='AbortError')tip('无法播放，请检查音频格式或点击播放重试')});
 }
 function select(track,start){
   audio.pause();
   if(url)URL.revokeObjectURL(url);
   if(art)URL.revokeObjectURL(art);
   $('art').style.backgroundImage='';$('art').textContent='夜';
   $('song').textContent=track?.title||'窗边的唱片机';
   current=track;render();mini.hidden=!current;syncMini();
   $('elapsed').textContent=$('duration').textContent='0:00';$('seek').value=0;
   if(!track){audio.removeAttribute('src');audio.load();return}
   audio.src=url=URL.createObjectURL(track.file);
   cover(track.file).then(blob=>{
     if(!disposed&&blob&&track===current){
       if(art)URL.revokeObjectURL(art);
       art=URL.createObjectURL(blob);$('art').textContent='';$('art').style.backgroundImage='url('+art+')';
     }
   }).catch(()=>{});
   if(start)play();
 }
 function next(d){
   if(!list.length)return;
   const step=order===2&&list.length>1?1+Math.floor(Math.random()*(list.length-1)):d;
   select(list[(list.indexOf(current)+list.length+step)%list.length],true);
 }
 audio.onended=()=>{if(order===1){audio.currentTime=0;play()}else next(1)};
 function syncMini(){
   mini.textContent=(audio.paused?'▶　':'Ⅱ　')+(current?.title||'');
   mini.title=audio.paused?'继续播放':'暂停音乐';
 }
 mini.addEventListener('click',()=>audio.paused?play():audio.pause(),{signal});
 audio.onplaying=()=>onMusic(true);
 audio.onplay=audio.onpause=()=>{
   if(audio.paused)onMusic(false);
   syncMini();
   $('toggleTrack').textContent=audio.paused?'播放':'暂停';
   panel.classList.toggle('spinning',!audio.paused);visual();
 };
 audio.ontimeupdate=audio.onloadedmetadata=()=>{
   $('elapsed').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration);
   $('seek').value=audio.duration?audio.currentTime/audio.duration*1000:0;
 };
 $('seek').oninput=e=>{if(audio.duration)audio.currentTime=e.target.value/1000*audio.duration};
 $('volume').oninput=e=>audio.volume=e.target.value/100;
 $('toggleTrack').onclick=()=>audio.paused?play():audio.pause();
 $('prevTrack').onclick=()=>next(-1);$('nextTrack').onclick=()=>next(1);
 $('order').onclick=()=>{$('order').textContent=modes[order=(order+1)%3]};
 $('importTrack').onclick=()=>input.click();
 input.onchange=()=>{add([...input.files]);input.value=''};
 panel.ondragover=e=>e.preventDefault();
 panel.ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])};
 $('backMusic').onclick=exit;
 panel.oncancel=e=>{e.preventDefault();exit()};
 signal.addEventListener('abort',()=>{
   disposed=true;audio.pause();audio.removeAttribute('src');audio.load();db?.close();analyser?.disconnect();
   cancelAnimationFrame(frame);panel.remove();
   if(url)URL.revokeObjectURL(url);if(art)URL.revokeObjectURL(art);
 },{once:true});
 let previous=0,pulse=0;
 function beat(){
   if(!analyser||audio.paused)return 0;
   analyser.getByteFrequencyData(samples);
   let bass=0;
   for(let i=1;i<7;i++)bass+=samples[i]/1530;
   pulse=Math.min(1,Math.max(pulse*.68,(bass-previous)*5,bass*.32));
   previous=bass;
   return pulse;
 }
 return {beat,open(){panel.showModal();visual()},close(){panel.close();cancelAnimationFrame(frame)}};
}
