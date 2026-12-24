import * as T from './vendor/three.module.min.js'

const brush=`
float hashPaper(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float wash(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashPaper(i),hashPaper(i+vec2(1,0)),f.x),
 mix(hashPaper(i+vec2(0,1)),hashPaper(i+1.),f.x),f.y);
}`

export function summerSky(){
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{clock:{value:0}},
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:brush+`
 varying vec3 ray;uniform float clock;
 void main(){
  vec3 d=normalize(ray);
  float y=max(d.y,0.);
  vec3 sky=mix(vec3(.91,.95,.96),vec3(.22,.724,.956),smoothstep(-.04,.29,y));
  sky=mix(sky,vec3(.057,.32,.74),smoothstep(.15,.87,y));
  vec2 q=d.xz/(.26+y)*vec2(1.14,1.65)+vec2(clock*.003,4.75);
  float body=wash(q)+.46*wash(q*2.4)+.21*wash(q*5.)+.115*wash(q*11.)+.045*wash(q*27.);
  float field=body-1.005-.62*smoothstep(.16,.63,y);
  float edge=smoothstep(-.004,.006,field)*smoothstep(.0,.095,y);
  float shade=wash(q*3.)*.24+field*.38+y;
  vec3 cloud=mix(vec3(.68,.81,.96),vec3(.91,.963,1.),smoothstep(.25,.28,shade));
  cloud=mix(cloud,vec3(1.,.995,.945),smoothstep(.38,.406,shade));
  cloud=mix(cloud,vec3(1.,1.,.99),.76*(1.-smoothstep(.0,.055,field)));
  sky=mix(sky,cloud,edge);
  float wisps=wash(q*vec2(1.6,13.))+.4*wash(q*13.);
  sky=mix(sky,vec3(.96,.985,1.),.32*smoothstep(1.,1.27,wisps)*smoothstep(.05,.25,y));
  gl_FragColor=vec4(sky+.012*(hashPaper(gl_FragCoord.xy)-.5),1.);
 }`})
 return new T.Mesh(new T.SphereGeometry(1180,48,28),material)
}

// A single shared, low-frequency contact map for streets and footings.
const contact={value:null}
export function bakeContact(world){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const g=canvas.getContext('2d')
 g.fillStyle='#fff';g.fillRect(0,0,1024,1024)
 g.translate(512,256);g.shadowBlur=10;g.shadowColor='#333';g.fillStyle='#898989'
 for(const b of world.buildings){
  if(b.bounds.min.y>2||b.name===5)continue
  const {min,max}=b.bounds;g.fillRect(min.x,min.z,max.x-min.x,max.z-min.z)
 }
 g.shadowBlur=3
 for(const cluster of world.fixed.values())for(const c of cluster.cells){
  if(c.draw)g.fillRect(c.center.x-1,c.center.z-1,2,2)
 }
 const map=new T.CanvasTexture(canvas);map.flipY=false;contact.value=map
}
export function paint(shader){
 shader.uniforms.contact=contact
 shader.vertexShader='varying vec3 sitePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsitePoint=position;')
 shader.fragmentShader=brush+'varying vec3 sitePoint; uniform sampler2D contact;\n'+shader.fragmentShader
 .replace('#include <color_fragment>',`#include <color_fragment>
 vec3 paint=diffuseColor.rgb;
 bool pane=paint.b>paint.r*2.1&&paint.b>.22&&paint.g>paint.r*1.22;
 float cameraRange=length(vViewPosition);
 vec2 paper=sitePoint.xz+sitePoint.y*vec2(.51,.84);
 float pigment=wash(paper*.43)*.065+wash(paper*vec2(.7,3.))* .045;
 float grain=hashPaper(floor(gl_FragCoord.xy*.75))-.5;
 diffuseColor.rgb*=.944+pigment+.048*grain;
 if(sitePoint.y<.35)diffuseColor.rgb*=mix(.48,1.,texture2D(contact,(sitePoint.xz+vec2(512.,256.))/1024.).r);
 if(paint.g>paint.r*1.42&&paint.g>paint.b*1.22){
  diffuseColor.rgb*=vec3(.82,1.02,1.18)*(.84+.29*wash(paper*.17));
 }
 `).replace('#include <opaque_fragment>',`
 vec3 worldN=inverseTransformDirection(normal,viewMatrix);
 float face=dot(worldN,normalize(vec3(.48,.81,.36)));
 float tier=.71+.16*smoothstep(-.07,.0,face)+.16*smoothstep(.42,.5,face);
 outgoingLight=mix(outgoingLight,diffuseColor.rgb*tier,.23);
 outgoingLight=mix(outgoingLight*vec3(.86,.96,1.12)+vec3(.018,.034,.063),outgoingLight*vec3(1.06,1.02,.97),smoothstep(.0,.5,face));
 if(pane){
  vec3 R=reflect(normalize(sitePoint-cameraPosition),worldN);
  float streak=fract(sitePoint.y*.32+.13*(sitePoint.x+sitePoint.z));
  vec3 reflected=mix(vec3(.04,.097,.182),vec3(.46,.80,.99),smoothstep(-.27,.42,R.y));
  reflected+=.115*smoothstep(.69,.76,streak)*(1.-smoothstep(.82,.84,streak));
    float paneId=hashPaper(floor(vec2((sitePoint.x+sitePoint.z)*.23,sitePoint.y*.25)));
  outgoingLight=mix(outgoingLight,reflected,.58)*(.84+.20*paneId);
 }
 if(sitePoint.y>.45&&abs(worldN.y)<.32){
  outgoingLight*=.82+.18*smoothstep(.42,2.5,sitePoint.y);
  float seams=abs(fract(sitePoint.y*.68)-.5);
  outgoingLight*=1.-.075*(1.-smoothstep(.0,.026,seams))*(1.-smoothstep(32.,72.,cameraRange));
 }
 #include <opaque_fragment>`)
}

export function crownGeometry(){
 const seed=new T.IcosahedronGeometry(1,0),v=seed.attributes.position,coords=[]
 for(const [x,y,z,scale] of [[0,.41,0,.74],[-.52,-.05,.05,.61],[.46,.04,.02,.66],[0,-.18,-.47,.6],[.07,-.17,.42,.61]]){
  for(let i=0;i<v.count;i++)coords.push(x+v.getX(i)*scale,y+v.getY(i)*scale*.91,z+v.getZ(i)*scale)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.computeVertexNormals();seed.dispose()
 return geo
}

export function inkHero(obj,mat){
 const animate=mat.onBeforeCompile
 const ink=new T.MeshBasicMaterial({side:T.BackSide,color:0x482b32,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})
 ink.onBeforeCompile=s=>{
  animate(s)
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>','transformed*=1.012;\n#include <project_vertex>')
 }
 obj.add(new T.Mesh(obj.geometry,ink))
 mat.onBeforeCompile=s=>{
  animate(s)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float k=dot(normal,normalize(vec3(.41,.76,.46)));
   vec3 shade=mix(vec3(.58,.37,.38),vec3(.96,.77,.60),smoothstep(-.13,-.06,k));
   shade+=.3*smoothstep(.50,.55,k);
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*shade,.59);
   #include <opaque_fragment>`)
 }
 obj.castShadow=true
 obj.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 obj.customDepthMaterial.onBeforeCompile=animate
}

