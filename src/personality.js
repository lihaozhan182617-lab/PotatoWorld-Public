import {Vector3,Box3,MathUtils} from 'three';

export function personality(model,life) {
 const targets=model.children.filter(o=>/巨舌茶杯|霸王之卵甜点|恶魔电锯|汽水鸡|痞子鼠鼠|青瓷阅读灯/.test(o.name))
   .map(o=>({o,center:new Box3().setFromObject(o).getCenter(new Vector3())}));
 const delta=new Vector3(),lastDir=new Vector3();
 const a=life.personality={look:0,up:0,turn:0,rush:0,mood:'好奇'};
 let idle=0,peak=0,ground=false,near=false,lastHello=-Infinity;
 let brake=-Infinity,land=-Infinity;
 return function update(now,dt,p,dir,speed,landed,mirror,preview){
   const reset=dt<=0||dt>.45;
   if(reset){peak=idle=0;brake=land=-Infinity}
   if(speed>.04||dir.dot(lastDir)<.9998||life.chasing)idle=0;
   else idle+=dt;
   lastDir.copy(dir);
   if(!reset&&landed&&!ground)land=now;
   ground=landed;
   if(peak>.52&&speed<.18){brake=now;peak=0}
   peak=Math.max(speed,peak*Math.exp(-Math.max(0,dt)*.55));
   if(!preview&&mirror&&!near&&now-lastHello>9000)lastHello=now;
   near=mirror;
   const pulse=(start,duration)=>Math.sin(Math.PI*MathUtils.clamp((now-start)/duration,0,1));
   const event=(id,duration)=>pulse(life.times[id]??-Infinity,duration);
   a.brake=pulse(brake,480);
   a.land=pulse(land,390);
   a.hello=preview?0:pulse(lastHello,1550);
   a.dress=event('dress',1450);
   a.sip=event('sip',1050);
   a.bite=event('bite',1400);
   const busy=a.dress+a.hello+a.bite+a.sip+Number(life.listening||life.chasing);
   const cycle=idle%26;
   a.yawn=busy||preview?0:Math.sin(Math.PI*MathUtils.clamp((cycle-17)/3,0,1));
   let x=0,y=0,best=1.05,turn=0;
   if(!preview&&!mirror){
     for(const {o,center} of targets){
       const rat=o.name.includes('痞子鼠鼠');
       if(life.chasing&&!rat)continue;
       if(rat&&o.parent!==model)o.parent.getWorldPosition(delta);
       else delta.copy(center);
       delta.sub(p);
       const d=delta.length();
       if(!life.chasing&&(d>best||dir.dot(delta)<.15*d))continue;
       best=d;
       x=(dir.x*delta.z-dir.z*delta.x)/Math.max(.1,d);
       y=delta.y/Math.max(.1,d);
       turn=-Math.atan2(x,dir.dot(delta)/Math.max(.1,d))*(life.chasing?.65:.12);
     }
   }
   if(idle>4&&!busy&&!preview&&!a.yawn){
     const glance=Math.sin((idle-4)*1.45)*Math.min(1,idle-4);
     x=.45*x+.55*glance;turn-=.21*glance;
   }
   const ease=reset?1:1-Math.exp(-dt*7);
   a.look+=(x-a.look)*ease;a.up+=(y-a.dress*.85-a.up)*ease;
   a.turn+=(turn-a.turn)*ease;a.rush+=((landed?0:speed*speed)-a.rush)*ease;
   a.mood=a.bite?'满足':a.sip?'畅饮':a.dress?'整理衣服':life.chasing?'围观鼠鼠':a.hello?'打招呼':a.yawn?'困了':a.land?'落地':a.brake?'刹车':a.rush>.35?'冲刺':life.listening?'听歌':idle>4?'东张西望':'好奇';
   return a;
 };
}
