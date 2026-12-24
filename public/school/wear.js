import * as T from './vendor/three.module.min.js';

// Coordinates follow potato.glb: height 1, forward +X, left/right ±Z.
export function outfit(potato){
 const group=new T.Group();group.name='土豆衣橱';potato.add(group);
 const ink=0x202137,ivory=0xffedcc,red=0xe45148,mint=0x75e2c2,gold=0xffb835;
 let key='',leaves=[],wings=[],glow=[];
 function add(g,color,x,y,z){
   const m=new T.Mesh(g,new T.MeshLambertMaterial({color}));
   m.position.set(x,y,z);m.layers.set(0);group.add(m);return m;
 }
 function ball(c,x,y,z,a,b,d){
   const m=add(new T.SphereGeometry(1,16,10),c,x,y,z);
   m.scale.set(a,b,d);return m;
 }
 function box(c,x,y,z,a,b,d){return add(new T.BoxGeometry(a,b,d),c,x,y,z)}
 function disk(c,x,y,z,r,h,r2=r){return add(new T.CylinderGeometry(r,r2,h,24),c,x,y,z)}
 function line(c,r,...points){
   return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),16,r,7,false),c,0,0,0);
 }
 function clear(){
   for(const o of group.children){o.geometry.dispose();o.material.dispose()}
   group.clear();leaves=[];wings=[];glow=[];
 }
 function rebuild(s,phones){
   clear();
   const hat=s.hat;
   if(hat==='贝雷帽'){
     ball(red,0,.462,0,.31,.11,.324).rotation.x=.16;disk(ink,0,.562,.018,.027,.055);
   }else if(hat==='草帽'){
     disk(0xebbb65,0,.426,0,.45,.033);disk(0xf5cd78,0,.512,0,.17,.167,.26);disk(red,0,.46,0,.257,.044);
   }else if(hat==='交通锥'){
     box(0xfa5918,0,.477,0,.42,.041,.42);disk(0xff6019,0,.674,0,.029,.387,.188);disk(ivory,0,.69,0,.089,.063,.118);
   }else if(hat==='煎蛋'){
     ball(ivory,0,.479,0,.307,.066,.261);ball(gold,.037,.531,0,.137,.084,.134);
   }else if(hat==='武士兜'){
     ball(ink,0,.42,0,.308,.19,.333);
     line(gold,.028,[.26,.697,-.235],[.32,.481,0],[.26,.697,.235]);
   }else if(hat==='瓶盖帽'){
     disk(red,0,.48,0,.274,.112);disk(ivory,0,.54,0,.215,.012);
     for(let i=0;i<16;i++)box(red,.27*Math.cos(i*.3927),.46,.27*Math.sin(i*.3927),.049,.084,.049);
   }else if(hat==='蛋糕帽'){
     disk(0xdf8756,0,.508,0,.217,.137);disk(ivory,0,.585,0,.224,.043);
     for(const z of [-.088,.088])ball(red,0,.637,z,.069,.074,.059);
   }else if(hat==='鼠耳'){
     for(const i of [-1,1]){ball(0x786869,0,.43,i*.248,.06,.153,.147);ball(0xffb5ad,.048,.43,i*.248,.018,.103,.097)}
   }else if(hat==='奶龙头套'||hat==='大狗面具'){
     const d=hat==='奶龙头套';
     ball(d?gold:0xa36a43,0,.423,0,.31,.202,.359);
     for(const i of [-1,1]){
       ball(d?0x9ac64e:ink,.275,.48,i*.123,.039,.045,.044);
       if(d)ball(ink,.31,.48,i*.123,.016,.027,.023);
       else ball(0x744125,.03,.387,i*.307,.089,.159,.092).rotation.x=-i*.34;
     }
     if(!d)ball(ink,.32,.414,0,.048,.046,.07);
   }
   if(s.form==='发芽'){
     line(0x629c3b,.021,[0,.47,0],[0,.61,0],[.035,.71,.024]);
     for(const i of [-1,1])leaves.push(ball(i>0?0x79c83d:0x4eab54,.035,.699,i*.12,.063,.045,.154));
   }
   if(s.form==='薯条')for(let i=-2;i<=2;i++)box(gold,0,.52,i*.092,.087,.32+.052*Math.cos(i*3),.08).rotation.x=i*.105;
   if(s.form==='机械'){
     line(ink,.016,[0,.46,0],[0,.58,.045],[0,.704,.08]);ball(red,0,.707,.08,.05,.05,.05);
   }
   if(s.glasses!=='无'){
     const round=s.glasses==='学者圆镜',visor=s.glasses==='赛博目镜';
     if(visor){box(ink,.369,.201,0,.087,.148,.635);box(mint,.417,.204,0,.018,.063,.557)}
     else{
       box(ink,.385,.216,0,.033,.026,.129);
       for(const i of [-1,1]){
         if(round)add(new T.TorusGeometry(.119,.014,7,24),0x745238,.382,.206,i*.153).rotation.y=Math.PI/2;
         else if(s.glasses==='像素墨镜'){
           box(ink,.387,.228,i*.17,.036,.092,.265);box(ink,.386,.166,i*.17,.038,.053,.184);
           for(let k=0;k<3;k++)box(ivory,.41,.253-k*.028,i*.17+.05-k*.028,.009,.029,.029);
         }else{
           ball(ink,.377,.205,i*.156,.043,.103,.145);
           if(s.glasses==='摇滚镜')box(red,.424,.2,i*.15,.016,.153,.027).rotation.x=.49;
         }
       }
     }
     for(const i of [-1,1])line(ink,.015,[.38,.226,i*.267],[.25,.22,i*.326],[0,.2,i*.353]);
   }
   if(phones!=='无'){
     const accent=phones==='复古耳机'?0xf2a33c:phones==='猫耳耳机'?0xfc8cab:mint;
     line(ink,.038,[0,.17,-.393],[0,.43,-.321],[0,.538,0],[0,.43,.321],[0,.17,.393]);
     for(const i of [-1,1]){
       ball(ink,0,.16,i*.373,.15,.165,.083);
       ball(accent,0,.16,i*.43,.118,.131,.047);
       ball(ink,0,.16,i*.468,.087,.096,.019);
       glow.push(ball(accent,0,.16,i*.489,.033,.035,.008));
       if(phones==='猫耳耳机')disk(accent,0,.514,i*.233,.006,.217,.118).rotation.x=i*.4;
     }
   }
   if(s.back==='小书包'){
     box(0x7f3a23,-.384,-.036,0,.169,.389,.405);box(0xb56639,-.48,-.078,0,.079,.159,.318);box(gold,-.529,-.035,0,.018,.047,.066);
   }else if(s.back==='武士刀'){
     box(ink,-.394,.041,0,.07,1.13,.065).rotation.x=.84;box(gold,-.39,.242,.23,.119,.033,.217).rotation.x=.84;
     box(red,-.394,.355,.352,.078,.283,.078).rotation.x=.84;
   }else if(s.back==='喷气包'){
     for(const i of [-1,1]){disk(0x95b6cb,-.389,.004,.152*i,.117,.42);disk(ink,-.389,-.22,.152*i,.072,.086,.117);ball(gold,-.389,-.327,.152*i,.064,.11,.065)}
   }else if(s.back==='气球束'){
     for(let i=-1;i<=1;i++){line(ivory,.006,[-.33,0,0],[-.47,.41,.21*i],[-.56,.74,.31*i]);ball([red,mint,gold][i+1],-.56,.84-.11*Math.abs(i),.31*i,.147,.182,.143)}
   }else if(s.back!=='无'){
     for(const i of [-1,1])for(let j=0;j<3;j++)wings.push(ball(s.back==='天使翼'?ivory:0x82336a,-.279,.13-j*.111,i*(.49-j*.038),.057,.091,.308-j*.042));
   }
   if(s.face==='害羞')for(const i of [-1,1])ball(0xff8483,.31,.102,i*.217,.022,.032,.052);
   if(s.eye==='星星眼'||s.eye==='爱心眼')for(const i of [-1,1]){
     const heart=s.eye==='爱心眼',shape=new T.Shape();
     if(heart){shape.moveTo(0,-.065);shape.bezierCurveTo(-.16,.053,-.034,.103,0,.034);shape.bezierCurveTo(.034,.103,.16,.053,0,-.065)}
     else for(let j=0;j<=10;j++){const a=j*Math.PI/5,r=j%2?.034:.078;shape[j?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))}
     const m=add(new T.ShapeGeometry(shape),heart?0xef355f:gold,.37,.203,i*.158);m.rotation.y=Math.PI/2;m.material.side=T.DoubleSide;
   }
   if(s.face==='哭泣')for(const i of [-1,1])ball(0x81e2ff,.358,.119,.169*i,.015,.067,.024);
 }
 function update(s,music,t){
   const phones=music&&s.phones==='无'?'头戴耳机':s.phones;
   const next=[s.hat,s.form,s.glasses,phones,s.back,s.eye,s.face].join('/');
   if(next!==key){key=next;rebuild(s,phones)}
   group.userData.headphones=phones;
   leaves.forEach((m,i)=>m.rotation.x=(i?1:-1)*(.44+.15*Math.sin(t*4)));
   wings.forEach((m,i)=>m.rotation.x=(i<3?1:-1)*(.48+.23*Math.sin(t*6)));
   for(const m of glow)m.material.emissive.setScalar(music?.42+.32*Math.sin(t*9):0);
 }
 return {update,clear};
}
