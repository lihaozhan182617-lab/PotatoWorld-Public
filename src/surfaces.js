import * as T from 'three';

// One periodic, mipmapped swatch. R = wash, G = wood, B = fibre, A = dry brush.
function swatch(){
 const n=256,data=new Uint8Array(n*n*4);
 let seed=167;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const table=Float32Array.from({length:n*n},rand);
 function noise(x,y,k){
   const u=x*k,v=y*k,i=Math.floor(u),j=Math.floor(v);
   const at=(a,b)=>table[(a&(k-1))+n*(b&(k-1))];
   const smooth=t=>t*t*(3-2*t);
   const a=smooth(u-i),b=smooth(v-j);
   return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
 }
 const byte=x=>Math.round(Math.min(1,Math.max(0,x))*255);
 for(let i=0;i<n*n;i++){
   const x=i%n/n,y=Math.floor(i/n)/n;
   const wash=.45*noise(x,y,4)+.27*noise(x,y,8)+.16*noise(x,y,16)+.12*noise(x,y,64);
   const knot=Math.exp(-(((x-.41)*9)**2+((y-.57)*5)**2));
   const u=x+.045*noise(x,y,4)+.011*noise(x,y,8)+.061*knot;
   const ring=Math.sin(6.283185*(u*21+noise(x,y,4)*.8));
   const grain=.52*noise(u,y/8,64)+.22*noise(u,y/32,128)+.24*noise(u,y/16,16);
   data[i*4]=byte(wash);
   data[i*4+1]=byte(grain+.09*ring-.24*Math.pow(.5+.5*ring,8)-.16*knot+.12);
   data[i*4+2]=byte(rand());
   data[i*4+3]=byte(.68*noise(x,y+wash*.08,32)+.32*noise(x,y,128));
 }
 const t=new T.DataTexture(data,n,n);
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;
 t.needsUpdate=true;
 return t;
}
const common=`
 uniform sampler2D brush;
 varying vec3 surfacePoint;
 float edgeFade(float dist,float width){return 1.-smoothstep(0.,width,dist);}
 float boxWash(vec2 uv,vec2 c,vec2 h,float w){
   return edgeFade(length(max(abs(uv-c)-h,vec2(0.))),w);
 }
 float waves(vec2 p){
   vec2 a=fract(p)-vec2(.5,0.);
   vec2 b=fract(p+.5)-vec2(.5,0.);
   float r=min(length(a),length(b));
   return 1.-smoothstep(.043,.088,abs(fract(r*5.)-.5));
 }
`;
const floorPaint=`
 vec2 f=P.xz;
 vec4 grain=texture2D(brush,vec2(f.x*2.9,f.y*.56)+vPlank.zw);
 float dark=1.-smoothstep(0.,max(.0018,fwidth(vPlank.x)),min(.06653-abs(vPlank.x),min(vPlank.y,1.-vPlank.y)));
 float wear=edgeFade(abs(abs(vPlank.x)-.063),.0015)*(1.-smoothstep(.001,.006,fwidth(vPlank.x)));
 float edge=min(min(P.x+1.72,1.76-P.x),min(P.z,5.04-P.z));
 float shade=.23*edgeFade(edge,.17)+.36*boxWash(f,vec2(-.88,1.27),vec2(.82,1.28),.18)
            +.24*boxWash(f,vec2(.91,.36),vec2(.69,.35),.43);
 col*=vec3(1.26,1.42,1.45)*(.65+.66*grain.g+.22*(grain.r-.5)+.11*(grain.b-.5));
 col*=1.-shade-.28*dark+.14*wear;
`;
const wallPaint=`
 vec2 panel=abs(N.y)>.7?P.xz:vec2(abs(N.x)>.7?P.z:P.x,P.y);
 vec4 wash=texture2D(brush,panel*.82);
 vec4 tooth=texture2D(brush,panel*4.1);
 float grain=.26*(wash.r-.5)+.085*(wash.a-.5)+.115*(tooth.a-.5)+.135*(tooth.b-.5);
 float corner=min(min(P.x+1.72,1.76-P.x),min(P.z,5.04-P.z));
 if(abs(N.y)<.7){
   float margin=abs(N.x)>.7?min(P.z,5.04-P.z):min(P.x+1.72,1.76-P.x);
   corner=min(margin,min(P.y,2.445-P.y));
   float y=P.y+.002*(wash.a-.5);
   if(y<.65){
     vec3 dye=P.z>5.03?vec3(.032,.066,.097):vec3(.125,.205,.217);
     float border=step(.619,y)+.56*step(.593,y)*step(y,.599);
     float motif=waves(panel*8.)*(1.-smoothstep(.002,.01,fwidth(panel.x)));
     col=mix(dye*(1.+motif*.32),vec3(.31,.182,.091),border);
     if(y>.636&&y<.642)col=vec3(.66,.43,.20);
   }else{
     col=mix(col,col*vec3(.82,.90,1.05),.7*(1.-smoothstep(.65,2.2,y)));
   }
   if(P.z<.002){
     col*=1.-.28*boxWash(panel,vec2(-.87,1.42),vec2(.65,.17),.11)
            -.23*boxWash(panel,vec2(-1.19,1.72),vec2(.46,.13),.12)
            -.22*boxWash(panel,vec2(.9,.68),vec2(.72,.04),.16);
   }
   if(P.x>1.75){
     // Broken gilded rings painted directly into the plaster.
     vec2 arc=P.zy-vec2(1.88,1.57);
     float radius=length(arc)+.006*(wash.r-.5)+.0018*(tooth.a-.5);
     float gild=edgeFade(abs(radius-.562),.0038)+.65*edgeFade(abs(radius-.582),.0021);
     float ink=1.-smoothstep(.54,.57,radius);
     col=mix(col,col*vec3(.51,.65,.77),ink*.64);
     col=mix(col,vec3(.84,.51,.21),gild*(.39+.38*tooth.r)*smoothstep(-.39,.19,arc.y+.35*arc.x));
     for(int j=0;j<3;j++){
       vec2 star=abs(arc-vec2(-.305+.066*float(j),.292+.041*sin(float(j)*4.)));
       float cut=star.x+star.y*.6;
       col=mix(col,vec3(.88,.63,.32),edgeFade(cut,.012+.008*float(j)));
     }
     col*=1.-.36*boxWash(panel,vec2(2.18,1.73),vec2(.16,.06),.09)
            -.34*boxWash(panel,vec2(1.70,1.41),vec2(.32,.07),.12)
            -.34*boxWash(panel,vec2(2.11,.958),vec2(.25,.07),.12);
   }
 }
 col*=1.+grain-.28*edgeFade(corner,.22);
`;
const timber=`
 vec2 q=abs(N.x)>.8?P.zy:vec2(P.x,abs(N.y)>.65?P.z:P.y);
 vec4 oak=texture2D(brush,q.yx*vec2(3.4,.82));
 col*=vec3(1.11,1.19,1.2)*(.71+.52*oak.g+.12*oak.r+.12*(oak.b-.5));
`;
const desk=`
 col=vec3(.24,.112,.067);
 ${timber}
 float rim=edgeFade(abs(P.y-.732),.012);
 col*=1.+.15*rim;
 col*=1.-.28*boxWash(P.xz,vec2(.298,.62),vec2(.14,.099),.032)
        -.31*boxWash(P.xz,vec2(.85,.44),vec2(.17,.116),.026)
        -.25*boxWash(P.xz,vec2(.57,.605),vec2(.042),.035)
        -.30*edgeFade(max(length(P.xz-vec2(1.287,.597))-.092,0.),.052);
`;
const stone=`
 vec2 q=vec2(P.x+P.z*.83,P.y+.21*P.z);
 vec4 chips=texture2D(brush,q*3.7);
 float seam=sin(134.*(q.y+.026*chips.r+.003*chips.a));
 float t=clamp(.52+.26*N.y+.72*(chips.r-.5)+.18*(chips.a-.5),0.,1.);
 float band=smoothstep(.22,.30,t)*.24+smoothstep(.44,.51,t)*.32+smoothstep(.66,.74,t)*.44;
 col=mix(vec3(.082,.102,.153),vec3(.56,.508,.397),mix(t,band,.51));
 float dry=smoothstep(.44,.68,chips.a);
 col*=1.-.14*dry*step(.7,sin(220.*(q.y+q.x*.59)))*(1.-smoothstep(.001,.006,fwidth(q.x)));
 col+=vec3(.091,.055,.018)*smoothstep(.87,.98,N.y)*chips.r;
 col*=.96+.13*smoothstep(.76,.92,seam)-.18*step(.83,chips.a)+.25*(chips.b-.5);
`;
const cloth=`
 vec2 q=vec2(P.x+.65*P.y,P.z+.8*P.y);
 vec4 fibers=texture2D(brush,q*5.);
 vec2 weave=sin(q*1610.)*(1.-smoothstep(vec2(.00045),vec2(.0028),fwidth(q)));
 col=mix(col,vec3(dot(col,vec3(.27,.64,.09))),.15);
 col*=vec3(.92,1.014,1.09)*(1.+.15*(fibers.a-.5)+.24*(fibers.b-.5)+dot(weave,vec2(.055)));
`;
// A block-print sun and two overlapping ridges on the red sketchbook.
const cover=`
 col=vec3(.48,.087,.049);
 if(P.y>.853 && N.y>.7){
   vec2 st=P.xz-vec2(.289,.638);
   vec2 uv=vec2(.99595*st.x+.08988*st.y,-.08988*st.x+.99595*st.y);
   vec4 printGrain=texture2D(brush,uv*11.);
   float chip=(printGrain.a-.5)*.0019;
   float edge=min(.093-abs(uv.x),.073-abs(uv.y));
   vec3 foil=vec3(.93,.64,.304);
   col=mix(col,foil,edgeFade(abs(edge-.007+chip*.4),.00135));
   if(edge>.011){
     col=mix(col,foil,edgeFade(max(0.,length(uv-vec2(.026,-.019))-.026+chip),.001));
     float ridge=abs(uv.x+.011)*.59-.017+chip*2.+.002*sin(uv.x*113.);
     if(uv.y>ridge)col=mix(vec3(.71,.59,.4),vec3(.081,.155,.168),smoothstep(-.011,.002,uv.y+chip*3.));
     if(uv.y>.032+.01*sin(uv.x*54.)+chip)col=vec3(.033,.071,.108)*(1.+.34*waves(uv*61.));
   }
   col*=.80+.29*printGrain.a+.14*printGrain.b;
 }
`;
const finishes=[
 [/人形装甲|学校 · 原始|格斯小猫|白鞋小鱼|恶魔电锯/,`
   float lightBand=dot(N,normalize(vec3(-.26,.86,.4)));
   float dryInk=texture2D(brush,(P.xy+P.zy)*3.2).a;
   float hatch=sin((P.x+P.z-P.y*.48)*520.+dryInk*3.);
   float cut=1.-smoothstep(.0008,.004,fwidth(P.x+P.z-P.y*.48));
   float dark=1.-smoothstep(.08,.22,lightBand+.16*dryInk);
   col*=1.06-.14*dark-.14*dark*cut*smoothstep(.53,.87,hatch);
   col+=vec3(.03,.023,.014)*smoothstep(.55,.64,lightBand);
   col*=.88+.12*smoothstep(.06,.24,abs(dot(normalize(vNormal),normalize(vViewPosition))));
 `],
 [/小草坪加杨树/,`
   float leaf=smoothstep(.002,.034,col.g-col.r);
   float bright=smoothstep(.025,.26,col.g);
   col=mix(col,mix(vec3(.033,.093,.063),vec3(.36,.51,.19),bright),leaf*.59);
   col*=.94+.17*texture2D(brush,P.xz*14.).a;
 `],
 [/NS · 柿子/,cover],
 [/气球 · 书桌椅/,`
   float rim=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
   float green=smoothstep(.012,.065,col.g-col.r);
   col=mix(col,col*vec3(.91,1.17,1.32)+vec3(.01,.02,.029),green);
   col*=1.-.36*smoothstep(.62,.94,rim);
   col+=vec3(.12,.15,.15)*smoothstep(.974,.998,dot(normalize(vNormal),normalize(vec3(.39,.64,.59))));
 `],
 [/小鬼 · 双柜|乌栗 · /,`
   vec4 stain=texture2D(brush,vec2((P.x+P.z)*4.,P.y*.96));
   col=(col*vec3(1.19,1.13,1.04)+vec3(.017,.008,.005))*(.77+.46*stain.g);
 `],
 [/NS · 栎木/,floorPaint],
 [/灰泥|贝灰色粉墙/,wallPaint],
 [/岩桌 · 深胡桃/,desk],
 [/蜜色山樱|胡桃|栗木收边|NS · 山樱|椴木/,timber],
 [/岩桌 · 山石|层岩|拳笔 · 石/,stone],
 [/棉纱|织面|蓝染布|亚麻包边|丝瓜络 · 原色/,cloth],
 [/百洁布 · 双面床/,`col=mix(col,vec3(.225,.154,.101),.43);${cloth}`],
 [/拉丝|发蓝钢|墨色钢|铜|拳笔 · 镍|夜色 · metal|耳机 · 原始|耳机架/,`
   float grazing=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),3.);
   float gleam=smoothstep(.935,.998,dot(normalize(vNormal),normalize(vec3(.32,.75,.56))));
   col*=.91+.16*texture2D(brush,vec2(P.x+P.z,P.y*29.)).g;
   col+=vec3(.76,.86,1.)*(.13*grazing+.22*gleam);
 `],
 [/白模 · 纸张|暖白纸|纸胶带|夜色 · paper/,`
   col*=vec3(.99,.962,.88)*(.94+.12*texture2D(brush,vec2(P.x+P.z,P.y)*6.).b);
 `],
 [/草地白花|床缘/,`
   col=mix(col,col.g*vec3(.73,1.,.69),.25);
   col*=vec3(.92,1.08,1.05);
 `]
];
export function surfaceStyles(signal){
 const texture=swatch();
 signal.addEventListener('abort',()=>texture.dispose(),{once:true});
 return function apply(mesh){
   const mat=mesh.material;
   const finish=finishes.find(([pattern])=>pattern.test(mat.name))?.[1];
   if(!finish)return;
   const board=finish===floorPaint;
   if(board){
     const g=mesh.geometry,p=g.getAttribute('position');
     g.computeBoundingBox();
     const {min,max}=g.boundingBox;
     const coords=new T.BufferAttribute(new Float32Array(4*p.count),4);
     for(let i=0;i<p.count;i++)coords.setXYZW(i,p.getX(i),(p.getZ(i)-min.z)/(max.z-min.z),mesh.position.z*.29,mesh.position.x*.8);
     g.setAttribute('plank',coords);
   }
   mat.customProgramCacheKey=()=>String(finishes.findIndex(pair=>pair[1]===finish))+'-room-art';
   mat.onBeforeCompile=s=>{
     s.uniforms.brush={value:texture};
     const varying=board?'varying vec4 vPlank;':'';
     s.vertexShader='varying vec3 surfacePoint;'+varying+(board?'attribute vec4 plank;':'')+'\n'+s.vertexShader.replace('#include <worldpos_vertex>',`
       #include <worldpos_vertex>
       surfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;
       ${board?'vPlank=plank;':''}
     `);
     s.fragmentShader=varying+common+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 P=surfacePoint;
       vec3 N=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));
       vec3 col=diffuseColor.rgb;
       ${finish}
       diffuseColor.rgb=max(col,vec3(.001));
     `);
   };
 };
}
