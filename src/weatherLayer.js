import * as T from 'three';
// Interior glazing only. No texture or geometry beyond the existing window.
export function weatherLayer(scene,signal){
 const clock={value:0},amount={value:0},strength={value:1};
 const glare={value:new T.Color(0)},clarity={value:0};
 const pane=new T.Mesh(new T.PlaneGeometry(1.58,1.342),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock,amount,glare,clarity},
   vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float clock,amount,clarity;uniform vec3 glare;varying vec2 st;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.37,79.2)))*34571.12);}
    float drop(vec2 uv,float rate){
      float seed=hash(vec2(floor(uv.x),.31));
      uv.y+=clock*rate*(.22+seed*.65)+sin(clock*1.3+seed*12.)*.055;
      vec2 id=floor(uv);
      float k=hash(id);
      vec2 p=fract(uv)-vec2(.18+.64*k,.2+.58*hash(id+2.));
      p.x+=.016*sin(uv.y*5.+k);
      float d=length(p*vec2(1.,.63));
      float size=.026+.073*hash(id-4.);
      float bead=1.-smoothstep(size-.024,size+.025,d);
      float glint=1.-smoothstep(.008,.044,length(p-vec2(.02,-.028)));
      float tail=(1.-smoothstep(.004,.037,abs(p.x)))*smoothstep(.0,.07,p.y)*(1.-smoothstep(.07,.33,p.y));
      return step(.42,k)*(.25*bead+.51*glint+.18*tail);
    }
    void main(){
      float water=drop(st*vec2(57.,25.),1.74)+drop(st*vec2(102.,54.),.18);
      float mist=.09+.19*pow(1.-st.y,3.);
      float veil=clarity*(.75+.25*smoothstep(.05,.8,st.y));
      float rainAlpha=amount*min(.93,mist+water);
      vec3 drops=mix(vec3(.15,.24,.37),vec3(.81,.90,1.),min(1.,water*2.));
      vec3 skyGlare=glare*(.76+.29*pow(1.-st.y,2.)+.07*st.x);
      float alpha=rainAlpha+veil*(1.-rainAlpha);
      gl_FragColor=vec4((skyGlare*veil*(1.-rainAlpha)+drops*rainAlpha)/max(.001,alpha),alpha);
      #include <colorspace_fragment>
    }`
 }));
 pane.name='内窗雨痕';pane.position.set(.93,1.369,-.058);pane.raycast=()=>{};
 const geometry=new T.BufferGeometry(),positions=[];
 for(let i=0;i<130;i++){
   const f=i<45;
   positions.push(f?1.06+.47*Math.sin(i*47):-.85+2.49*(i*.7167%1),f?.78+.33*(i*.618%1):.77+1.28*(i*.837%1),f?.14+.59*(i*.781%1):.16+1.64*(i*.387%1));
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const dust=new T.Points(geometry,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,strength},
   vertexShader:`uniform float clock,strength;varying float opacity;
    void main(){
      float p=float(gl_VertexID)*4.7;vec3 pos=position;
      pos+=vec3(.043*sin(clock*.47+p),.03*cos(clock*.51+p*1.9),.035*sin(clock*.38+p*3.));
      vec4 view=modelViewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(3.4/max(.1,-view.z),1.,4.6);
      opacity=(.14+.12*sin(p+clock*.81))*strength*smoothstep(.21,.66,-view.z);
    }`,
   fragmentShader:`varying float opacity;void main(){
     gl_FragColor=vec4(1.,.856,.625,opacity*(1.-smoothstep(.02,.5,length(gl_PointCoord-.5))));
   }`
 }));
 dust.name='窗边微尘';scene.add(pane,dust);
 const tints={清晨:new T.Color(0xffddb3),正午:new T.Color(0xb3deff),黄昏:new T.Color(0xff9360),星夜:new T.Color(0x111d38)};
 const frustum=new T.Frustum(),matrix=new T.Matrix4();
 function update(t,wet,phase,lamp,room,camera,k){
   glare.value.lerp(tints[phase],k);clarity.value+=(({清晨:.49,正午:.72,黄昏:.47,星夜:0}[phase])-clarity.value)*k;
   clock.value=t;amount.value=wet;
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   pane.visible=wet>.004||clarity.value>.004;
   geometry.setDrawRange(0,phase==='星夜'?45:130);
   strength.value=(phase==='星夜'?lamp*.72:1)*(1.-wet);
   dust.visible=room&&strength.value>.035;
   return (dust.visible&&frustum.intersectsObject(dust))||(wet>.004&&frustum.intersectsObject(pane));
 }
 signal.addEventListener('abort',()=>{for(const o of [pane,dust]){o.removeFromParent();o.geometry.dispose();o.material.dispose()}},{once:true});
 return {update};
}
