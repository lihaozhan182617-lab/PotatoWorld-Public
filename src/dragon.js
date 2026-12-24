import * as T from 'three';

// The source GLB is a single mesh sculpted with its mouth open.
// Leave the GLB vertices intact. A separate rounded face covers the open jaw at rest.
export function dragonPose(dragon){
 const sm=T.MathUtils.smoothstep;
 const bend={value:.39},pulse={value:0},laughing={value:0},blink={value:0};
 const original=dragon.material;
 dragon.material=new T.MeshLambertMaterial({map:original.map,side:T.DoubleSide,emissive:0x281703});
 original.normalMap?.dispose();original.dispose();
 dragon.material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{bend,pulse,laughing});
   s.vertexShader='uniform float bend,pulse,laughing;varying vec3 facePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     facePoint=position;
     float upper=smoothstep(.018,.11,position.y);
     float a=bend*upper;
     float c=cos(a),sn=sin(a);
     vec2 hip=vec2(-.004,.044);
     transformed.xy=hip+mat2(c,sn,-sn,c)*(position.xy-hip);
     transformed.y-=pulse*.005*upper;
     transformed.z*=1.+.034*pulse*upper;
     transformed.x-=pulse*.002*smoothstep(.02,.064,position.y)*(1.-smoothstep(.072,.11,position.y));
   `);
   s.fragmentShader='varying vec3 facePoint;uniform float laughing;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=facePoint*1000.;
     if(laughing<.5 && p.y>122.)discard;
     float dz=abs(p.z)-7.7;
     float h=dot(p.xy-vec2(14.,146.),vec2(.6,.8));
     float lid=(1.-smoothstep(.33,.66,abs(h-.74+.14*dz*dz)))*(1.-smoothstep(1.9,2.55,abs(dz)));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.014,.005),lid*(1.-smoothstep(18.,23.,p.x)));
   `).replace('#include <opaque_fragment>',`
     float neck=smoothstep(.102,.118,facePoint.y)*(1.-smoothstep(.018,.034,abs(facePoint.z)));
     if(laughing<.5)outgoingLight=mix(outgoingLight,vec3(.51,.325,.043),neck*.96);
     #include <opaque_fragment>
   `);
 };
 const skin=new T.MeshLambertMaterial({emissive:0x281703});
 const face=new T.Mesh(new T.SphereGeometry(1,48,32),skin);
 face.scale.set(.0206,.020,.0175);
 face.name='奶龙 · 微笑';
 dragon.add(face);
 skin.onBeforeCompile=s=>{
   s.uniforms.blink=blink;
   s.vertexShader='varying vec3 uvFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     uvFace=position;
     if(position.y<0.){
       float u=-position.y;
       float radius=1.+.19*u*u;
       radius*=1.-smoothstep(.77,1.,u);
       transformed.xz=normalize(position.xz+vec2(.00001))*radius;
       transformed.x+=.16*u*u;
       transformed.y*=1.44;
     }
   `);
   s.fragmentShader='varying vec3 uvFace;uniform float blink;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=uvFace;
     vec3 skin=mix(vec3(1.,.65,.06),vec3(1.,.80,.16),smoothstep(-.86,.6,p.y));
     vec2 eye=vec2(abs(p.z)-.605,p.y-.22);
     eye.y/=1.-.91*blink;
     float rim=length(eye/vec2(.186,.219));
     vec3 green=mix(vec3(.22,.39,.056),vec3(.69,.95,.29),smoothstep(-.19,.16,eye.y));
     vec3 iris=mix(green,vec3(.009,.012,.014),1.-smoothstep(.096,.122,length(eye*vec2(1.17,1.))));
     iris+=vec3(.88)*(1.-smoothstep(.014,.045,length(eye-vec2(.022,.045))));
     float mouth=1.-smoothstep(.009,.029,abs(p.y+.214-.32*p.z*p.z));
     mouth*=1.-smoothstep(.36,.445,abs(p.z));
     if(p.x<0.){
       skin=mix(skin,iris,1.-smoothstep(.91,1.,rim));
       skin=mix(skin,vec3(.35,.082,.012),mouth);
     }
     diffuseColor.rgb=skin;
   `).replace('#include <opaque_fragment>',`
     outgoingLight=mix(outgoingLight,vec3(.51,.325,.043),1.-smoothstep(-.54,-.16,uvFace.y));
     #include <opaque_fragment>
   `);
 };
 // Match pointer hits to the visible head even at the peak of a bow.
 const head=new T.Sphere(new T.Vector3(),.048);
 const point=new T.Vector3(),local=new T.Vector3();
 dragon.raycast=function(ray,hits){
   head.center.copy(face.position).applyMatrix4(this.matrixWorld);
   if(ray.ray.intersectSphere(head,point)){
     const distance=point.distanceTo(ray.ray.origin);
     if(distance>=ray.near&&distance<=ray.far)hits.push({distance,point:point.clone(),object:this});
   }
   const body=[];
   T.Mesh.prototype.raycast.call(this,ray,body);
   for(const hit of body)if(this.worldToLocal(local.copy(hit.point)).y<.117)hits.push(hit);
 };
 // Front is -X. Bend from the hips with stationary feet. Sample absolute
 // audio time, never add offsets to the previous frame.
 const beats=[[0,.06],[.43,-.05],[2.12,.88],[2.96,.49],[3.41,-.045],[4.37,.08],[5.51,.75],[6.45,.42],[7.37,.84],[8.47,-.05],[9.45,.31],[10.61,.91],[11.77,.34],[12.11,.29],[12.36,-.02],[12.84,.55],[13.01,.39]];
 function update(t,u,active,jump){
   const weight=active?sm(u,0,.15)*(1-sm(u,12.69,13.0)):0;
   let pose=.39;
   if(weight){
     const i=beats.findIndex(([at])=>at>u);
     if(i>0){
       const [a,x]=beats[i-1],[b,y]=beats[i];
       pose=T.MathUtils.lerp(x,y,sm(u,a,b));
     }
   }
   const bob=.5+.5*Math.sin(u*23.4+.4);
   bend.value=T.MathUtils.lerp(.39+.012*Math.sin(t*2.1)-jump*.14,pose+.065*bob,weight);
   pulse.value=weight*bob;
   laughing.value=weight;
   face.visible=weight<.5;
   blink.value=Math.max(1-sm(Math.abs(t%5.8-3.4),.025,.14),sm(weight,.04,.47));
   const a=bend.value,c=Math.cos(a),sn=Math.sin(a);
   face.position.set(-.004+.024*c-.087*sn,.044+.024*sn+.087*c-pulse.value*.005,0);
   face.rotation.z=.095;
   dragon.rotation.y=-.86+.055*weight*Math.sin(u*7);
 }
 update(0,0,false,0);
 return update;
}
