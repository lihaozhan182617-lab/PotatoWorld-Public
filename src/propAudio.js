export const motorCurve=[[0,48,0],[.09,80,.12],[.22,53,.08],[.56,164,.15],[.86,155,.14],[1.09,110,.11],[1.37,186,.15],[1.75,160,.13],[2.18,39,.05],[2.25,32,0]];
// Short synthesized sounds, started only by a user gesture.
export function propAudio(signal,life){
 const positions={pane:[.91,1.43,0],dragon:[1.491,.27,4.802],dog:[1.675,1.917,2.209],saw:[1.63,1.35,4.03],pop:[.93,.36,1.23],bite:[1.29,.76,.6],pour:[.575,.81,.61],sniff:[1.67,1.17,1.98],cry:[.12,.22,2.88],music:[1.69,1.22,.94]};
 const buses=new Map();
 let destination,voiceSource,air,rain,roomTone,patter,listener;
 function spatial(camera,key,{gain,pan}){
   const [x,y,z]=positions[key],p=camera.position,m=camera.matrixWorld.elements;
   const d=Math.hypot(x-p.x,y-p.y,z-p.z);
   const side=((x-p.x)*m[0]+(y-p.y)*m[1]+(z-p.z)*m[2])/Math.max(.25,d);
   const centered=key==='music'&&document.getElementById('music')?.open;
   gain.gain.setTargetAtTime(centered?1:1/(1+.39*Math.max(0,d-.58)),ctx.currentTime,.055);
   pan.pan.setTargetAtTime(centered?0:.74*side,ctx.currentTime,.06);
 }
 function channel(key){
   if(!positions[key])return ctx.destination;
   if(!buses.has(key)){
     const gain=ctx.createGain(),pan=ctx.createStereoPanner();
     gain.connect(pan).connect(ctx.destination);
     buses.set(key,{gain,pan});
     if(listener)spatial(listener,key,{gain,pan});
   }
   return buses.get(key).gain;
 }
 function bed(hz,buffer=noise,out=ctx.destination){
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   n.buffer=buffer;n.loop=true;
   filter.type='lowpass';filter.frequency.value=hz;
   gain.gain.value=0;n.connect(filter).connect(gain).connect(out);n.start();
   return gain.gain;
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&ctx)for(const gain of [air,rain,roomTone,patter])gain.setTargetAtTime(0,ctx.currentTime,.08);
 },{signal});
 const attached=new WeakSet();
 life.audio={
   attach(element,key){
     if(!init()||attached.has(element))return;
     ctx.createMediaElementSource(element).connect(channel(key));attached.add(element);
   },
   update(camera,wet,speed,phase){
     listener=camera;
     if(!ctx)return;
     buses.forEach((bus,key)=>spatial(camera,key,bus));
     air.setTargetAtTime(Math.min(.105,speed*.049),ctx.currentTime,.13);
     const duck=life.listening ? .32 : 1;
     rain.setTargetAtTime(wet ? .038*duck : 0,ctx.currentTime,.34);
     patter.setTargetAtTime(wet ? .21*duck : 0,ctx.currentTime,.29);
     roomTone.setTargetAtTime(phase?({清晨:.017,正午:.023,黄昏:.014,星夜:.009}[phase]||0)*duck:0,ctx.currentTime,.51);
   },
   voice(element){
     if(!init())return;
     voiceSource??=ctx.createMediaElementSource(element);
     voiceSource.disconnect();voiceSource.connect(channel('sniff'));
   },
   music(){init();return {ctx,output:channel('music')}}
 };
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,init,{once:true,signal});
 let ctx,noise,engine;
 const notes=[82.41,110,146.83,196,246.94,329.63];
 function init(){
   if(!window.AudioContext)return false;
   if(!ctx){
     ctx=new AudioContext();
     noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
     const samples=noise.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
     air=bed(390);rain=bed(2700);roomTone=bed(235);
     // A quiet spatial layer of short impacts on the glass, mixed separately from rain.
     const drops=ctx.createBuffer(1,ctx.sampleRate*9,ctx.sampleRate);
     const a=drops.getChannelData(0);
     for(let i=0;i<355;i++){
       const start=Math.floor(Math.random()*(a.length-4500)),pitch=490+Math.random()*2450;
       const level=.07+.35*Math.random()**3;
       for(let j=0;j<3200;j++){
         const t=j/ctx.sampleRate;
         a[start+j]+=level*(Math.sin(6.283*pitch*t*(1.-t*1.9))+.52*samples[j])*Math.exp(-132*t)*Math.min(1,t*1600);
       }
     }
     patter=bed(3650,drops,channel('pane'));
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   return true;
 }
 signal.addEventListener('abort',()=>ctx?.close(),{once:true});
 function burst(t,length,freq,amp,dest=destination){
   const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   n.buffer=noise;n.loop=true;
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.68;
   gain.gain.setValueAtTime(amp,t);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
   n.connect(filter).connect(gain).connect(dest);n.start(t);n.stop(t+length);
 }
 function tone(t,duration,start,end,volume,type='sine'){
   const osc=ctx.createOscillator(),env=ctx.createGain();
   osc.type=type;
   osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(volume,t+.004);
   env.gain.exponentialRampToValueAtTime(.00005,t+duration);
   osc.connect(env).connect(destination);osc.start(t);osc.stop(t+duration+.02);
 }
 function motor(t){
   if(engine && t<engine.end)return;
   engine={end:t+motorCurve.at(-1)[0]};
   const rev=ctx.createGain(),filter=ctx.createBiquadFilter();
   filter.type='lowpass';filter.Q.value=2;
   filter.connect(rev).connect(destination);
   const curve=motorCurve;
   const wobble=ctx.createOscillator(),vibrato=ctx.createGain();
   wobble.frequency.value=24;vibrato.gain.value=4;wobble.connect(vibrato);
   wobble.start(t);wobble.stop(t+motorCurve.at(-1)[0]);
   for(const [dt,hz,level] of curve){
     rev.gain.linearRampToValueAtTime(level,t+dt);
     filter.frequency.linearRampToValueAtTime(350+hz*15,t+dt);
   }
   for(const ratio of [1,1.027,2.01]){
     const osc=ctx.createOscillator();osc.type=ratio===1?'square':'sawtooth';
     vibrato.connect(osc.frequency);
     for(const [dt,hz] of curve)osc.frequency.linearRampToValueAtTime(hz*ratio,t+dt);
     osc.connect(filter);osc.start(t);osc.stop(t+motorCurve.at(-1)[0]);
   }
   burst(t,4.8,2100,.97,filter);burst(t,.19,950,.19);
 }
 return function play(action,index=0,delay=0){
   if(!init()||action==="unlock")return;
   destination=channel(action==='string'?'saw':action==='gulp'?'pour':action);
   const t=ctx.currentTime+delay;
   if(action==='pour'){
     for(let j=0;j<29;j++){
       const at=t+j*.047;
       burst(at,.22,1100+j*32,.088);
       const hz=330+j*14+Math.random()*230;
       tone(at,.115,hz,hz*1.56,.055);
     }
   }else if(action==='gulp'){
     burst(t,.22,1550,.14);
     tone(t,.144,430,148,.12);
     tone(t+.13,.13,172,348,.135);
     burst(t+.235,.21,450,.19);
     tone(t+.28,.21,380,95,.13);
   }else if(action==='sniff'){
     burst(t,.65,2600,.16);
   }else if(action==='cry'){
     // A rising and falling voiced wail with two moving vowel resonances.
     const bus=ctx.createGain();
     bus.connect(destination);
     for(let i=0;i<5;i++){
       const at=t+i*.65,hz=[415,475,380,500,410][i];
       const osc=ctx.createOscillator(),env=ctx.createGain();
       osc.type='sawtooth';
       for(const [dt,m] of [[0,.65],[.12,1.28],[.24,1.19],[.32,1.24],[.53,.75],[.59,.58]]){
         osc.frequency.linearRampToValueAtTime(hz*m,at+dt);
       }
       env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(.29,at+.065);
       env.gain.linearRampToValueAtTime(.19,at+.38);env.gain.linearRampToValueAtTime(0,at+.59);
       osc.connect(env);
       for(const formant of [890,1450]){
         const vowel=ctx.createBiquadFilter();vowel.type='bandpass';vowel.Q.value=2.6;
         vowel.frequency.setValueAtTime(formant*.49,at);
         vowel.frequency.linearRampToValueAtTime(formant,at+.115);
         env.connect(vowel).connect(bus);
       }
       osc.start(at);osc.stop(at+.61);burst(at+.51,.13,1240,.14,bus);
     }
     return ()=>bus.disconnect();
   }else if(action==='pop'){
     burst(t,.14,2300,.42);tone(t,.135,395,48,.34);burst(t+.012,.2,630,.15);
   }else if(action==='eclipse'){
     if(!life.lighting.ambient)return;
     tone(t+.38,2.6,146.83,73.42,.078);
     tone(t+.6,2.25,220,110,.048);
     tone(t+1.12,2.2,587.33,587.33,.024);
   }else if(action==='bite'){
     // A crisp bite followed by two softer chewing sounds.
     const pitch=[1,1.08,.94][index-1];
     burst(t,.14,3200*pitch,.36);
     burst(t+.036,.12,1650*pitch,.31);
     for(const offset of [.08,.24]){
       burst(t+offset,.16,850*pitch,.34);
       tone(t+offset,.125,285*pitch,105,.16,'triangle');
       tone(t+offset+.042,.1,490*pitch,230,.072);
     }
   }else if(action==='saw')motor(t);
   else{
     const hz=notes[index];
     burst(t,.044,2400,.04);
     for(const [k,amp] of [1,.64,.35,.2,.12,.08].entries()){
       const freq=hz*(k+1);
       tone(t,1.4/(1+k*.42),freq*1.004,freq,.094*amp);
     }
   }
 };
}
