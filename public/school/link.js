import * as T from './vendor/three.module.min.js'
import {outfit} from './wear.js'
const colors=[
 '1e1e1e','534542','771d14','957b31','375231','326175','06065c','661c69','746442','242e30','556fa2','0e146c','0b166f','501413',
 '801b11','bcb2b0','b1291b','e6dd52','bdc845','9bb1bf','565790','a8659b','d7c5a1','bfbe7e','afb1ac','7960a2','953f66','ac8f71'
]
function read(key){
 try{return localStorage.getItem('room33-'+key)}catch{return null}
}
function dress(hero){
 const look={glasses:'无',back:'无',phones:'无',hat:'无',eye:'原样',face:'微笑',form:'原样'}
 try{Object.assign(look,JSON.parse(read('look-v1')))}catch{}
 const gear=outfit(hero.pivot)
 const tint=colors[read('potato-color')]
 const material=hero.pivot.children[0].material
 material.onBeforeCompile=s=>{
  s.uniforms.paint={value:new T.Color(tint?'#'+tint:'#ffffff')}
  s.uniforms.amount={value:tint?1:0}
  s.uniforms.coat={value:look.form==='薯条'?4:['无','水手服','西装','卫衣','武士服','睡衣'].indexOf(look.coat)}
  s.uniforms.form={value:['原样','烤土豆','黄金','机械','马赛克','幽灵'].indexOf(look.form)}
  s.vertexShader='varying vec3 bodyPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbodyPos=position;')
  s.fragmentShader='varying vec3 bodyPos; uniform float coat,form,amount; uniform vec3 paint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 raw=diffuseColor.rgb;
     float skin=smoothstep(.04,.23,raw.r)*smoothstep(.01,.13,raw.r-raw.b);
     vec3 dyed=paint*clamp(raw.r/.64,.36,1.28);
     vec3 base=mix(raw,dyed,skin*amount);
     vec3 p=bodyPos;
     if(form==1.)base=mix(base,vec3(.22,.063,.012)*raw.r,skin);
     if(form==2.)base=mix(base,vec3(1.,.52,.042),skin);
     if(form==3.)base=mix(base,vec3(.37,.45,.58)*(.5+raw.r),skin);
     if(form==4.)base=floor(base*3.+.35)/3.+.03;
     if(form==5.)base=mix(base,vec3(.56,.95,.94),skin);
     if(coat>0.&&p.y<-.027&&p.y>-.337&&abs(p.z)<.402){
       vec3 navy=vec3(.024,.048,.12),white=vec3(.94,.88,.72),scarlet=vec3(.81,.055,.046);
       float z=abs(p.z);
       bool front=p.x>.15;
       bool collar=front&&z<(p.y+.225)*1.1;
       if(coat==1.){base=navy;if(collar||p.y<-.29)base=white;if(front&&z<.044&&p.y>-.26)base=scarlet;}
       if(coat==2.){base=vec3(.025,.028,.042);if(collar)base=white;if(front&&z<.029&&p.y>-.23)base=scarlet;}
       if(coat==3.){base=vec3(.085,.44,.37);if(front&&abs(z-.092)<.009&&p.y>-.21)base=white;if(p.y<-.287)base*=.54;}
       if(coat==4.){base=mod(floor(p.y*34.),2.)==0.?scarlet:navy;if(front&&z<.046)base=vec3(.95,.55,.1);}
       if(coat==5.){base=sin(p.z*74.)>0.?vec3(.52,.69,.97):white;if(p.y>-.065)base=navy;}
       base*=clamp(.59+raw.r,.64,1.08);
     }
     diffuseColor.rgb=base;
  `)
 }
 const update=t=>gear.update(look,false,t)
 update(0)
 return update
}
function save(canvas){
 const key='room33-selfies-v1'
 let list
 try{list=JSON.parse(localStorage.getItem(key)??'[]')}catch{}
 if(!Array.isArray(list))throw Error('相册读取失败，请按 Enter 导出')
 if(list.length>=18)throw Error('相册已满，请先在书房电脑里删除照片')
 const thumb=document.createElement('canvas'),ratio=Math.min(1,800/Math.max(canvas.width,canvas.height))
 thumb.width=canvas.width*ratio;thumb.height=canvas.height*ratio
 thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height)
 list.unshift({id:Date.now(),src:thumb.toDataURL('image/jpeg',.88),pin:!list.length})
 try{localStorage.setItem(key,JSON.stringify(list))}catch{throw Error('存储空间不足，请按 Enter 导出')}
}
export const room={divine:read('eclipse-v1')==='divine',save,dress}
