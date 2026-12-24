// Local Web Audio synthesis. A voice is one complete event including its layers.
let ctx,master,limiter,noise,wind,windFilter,chargeTone,chargeGain,analyser
let fast=false,peak=0,bursts=0
const events=new Set(),recent=new Map()
export function mute(){return ctx?.suspend()}
export function audioState(){return ctx?.state}
export function audioInfo(){
 if(analyser){
  const data=new Float32Array(analyser.fftSize)
  analyser.getFloatTimeDomainData(data)
  peak=data.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
 }
 return {events:events.size,peak,bursts}
}
export function resetAudio(){
 fast=false;bursts=0;recent.clear()
 for(const event of events)event.stop()
 events.clear()
 if(!ctx)return
 for(const g of [wind,chargeGain]){
  g.gain.cancelScheduledValues(ctx.currentTime);g.gain.value=0
 }
}
export function start(){
 if(ctx)return ctx.state==='running'?undefined:ctx.resume()
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=Number(document.getElementById('vol')?.value??.45)
 limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-17;limiter.ratio.value=8;limiter.attack.value=.003
 analyser=ctx.createAnalyser();analyser.fftSize=1024
 limiter.connect(master).connect(analyser).connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true
 windFilter=ctx.createBiquadFilter();windFilter.type='bandpass';windFilter.Q.value=.46
 wind=ctx.createGain();wind.gain.value=0
 src.connect(windFilter).connect(wind).connect(limiter);src.start()
 chargeTone=ctx.createOscillator();chargeTone.type='triangle'
 chargeGain=ctx.createGain();chargeGain.gain.value=0
 chargeTone.connect(chargeGain).connect(limiter);chargeTone.start()
}
export function volume(value){
 if(ctx)master.gain.setTargetAtTime(value,ctx.currentTime,.018)
}
function vector(target,prefix,v){
 target[prefix+'X'].value=v.x;target[prefix+'Y'].value=v.y;target[prefix+'Z'].value=v.z
}
export function listen(cam,s,v,charge=0){
 if(!ctx)return
 const now=ctx.currentTime,L=ctx.listener
 vector(L,'position',cam.position)
 vector(L,'forward',cam.getWorldDirection(cam.position.clone()))
 vector(L,'up',cam.up.clone().applyQuaternion(cam.quaternion))
 wind.gain.setTargetAtTime(.63*s*s,now,.08)
 windFilter.frequency.setTargetAtTime(235+1400*s,now,.09)
 chargeTone.frequency.setTargetAtTime(115+410*charge*charge,now,.025)
 chargeGain.gain.setTargetAtTime(.085*charge,now,.025)
 if(s>.86&&!fast){sound('rush',cam.position);fast=true;bursts++}
 if(s<.45)fast=false
}
// fundamental, duration, noise cutoff, peak, ringing partials
const tones={
 step:[90,.17,480,.26],fly:[245,.48,920,.28],rush:[78,1.16,2550,.9],
 punch:[180,.16,1350,.32],kick:[105,.32,960,.46],heavy:[82,.74,600,.85],
 fall:[62,2.5,510,1.05],debris:[165,.29,1480,.25],shoot:[480,.36,2600,.47],boom:[72,1.4,870,1.1],
 glass:[2840,.54,9100,.39,4],wood:[248,.24,970,.4,2],metal:[812,.79,4200,.35,3],
 brick:[142,.41,1570,.62],stone:[96,.58,890,.61]
}
const names={玻:'glass',窗:'glass',木:'wood',金:'metal',铝:'metal',砖:'brick',瓦:'brick'}
export function sound(key,p){
 if(!ctx||ctx.state==='suspended')return
 const k=names[key]|| (tones[key]?key:'stone')
 const t=ctx.currentTime,priority=['boom','rush','fall','heavy','shoot'].includes(k)
 if(events.size>=(priority?16:11)||t-(recent.get(k)??-2)<(k==='fall'?.55:k==='debris'?.14:.065))return
 recent.set(k,t)
 const [hz,len,cut,level,partials=1]=tones[k]
 const pan=ctx.createPanner()
 pan.panningModel='equalpower';pan.refDistance=17;pan.rolloffFactor=.83
 vector(pan,'position',p);pan.connect(limiter)
 const nodes=[],sources=[]
 const event={stop(){for(const src of sources)src.stop();finish()}}
 function finish(){if(!events.delete(event))return;pan.disconnect();nodes.forEach(n=>n.disconnect())}
 events.add(event)
 let remaining=0
 function layer(src,delay,duration,amp,filter){
  const start=t+delay,g=ctx.createGain()
  g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(amp,start+.008)
  g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  if(filter){src.connect(filter).connect(g);nodes.push(filter)}else src.connect(g)
  g.connect(pan);nodes.push(src,g);sources.push(src);remaining++
  src.onended=()=>{if(--remaining===0)finish()}
  src.start(start);src.stop(start+duration)
 }
 for(let i=0;i<partials;i++){
  const osc=ctx.createOscillator(),f=hz*(1+.49*i)*(.94+.12*Math.random())
  osc.type=partials>1?'sine':'triangle'
  osc.frequency.setValueAtTime(f,t)
  osc.frequency.exponentialRampToValueAtTime(Math.max(32,f*(partials>1?.86:.27)),t+len*.67)
  layer(osc,i*.016,len*.8,level*(partials>1?.16:.41)/(i+1))
 }
 const count=k==='fall'?6:priority?2:1
 for(let i=0;i<count;i++){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  src.buffer=noise;src.playbackRate.value=.83+Math.random()*.29
  filter.frequency.setValueAtTime(cut*(1+i*.31),t)
  filter.frequency.exponentialRampToValueAtTime(120,t+len)
  layer(src,i*len/count*.75,len/(1+i*.62),level*1.48/(1+i*.34),filter)
 }
}

