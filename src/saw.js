import * as T from 'three';
import { motorCurve } from './propAudio.js';

// room33 local coordinates, in metres. +X is the axle. The guitar covers
// the rear half of the disk, so reuse the exposed half twice around the hub.
const hub=new T.Vector3(0,-.295,.012);
const radius=.15;
const edge=new T.Vector2(-.700909,.713250); // cut across the two ends of the guard
function rimGeometry(source){
  const g=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
  const index=source.index.array, p=source.attributes.position;
  const selected=[];
  for(let i=0;i<index.length;i+=3){
    let outer=false,front=false,near=false;
    for(let j=i;j<i+3;j++){
      const v=index[j],y=p.getY(v)-hub.y,z=p.getZ(v)-hub.z;
      const r=y*y+z*z;
      outer ||= r>radius*radius;
      front ||= y*edge.x+z*edge.y>=0;
      near ||= r<.23*.23;
    }
    if(outer&&front&&near)selected.push(index[i],index[i+1],index[i+2]);
  }
  g.setIndex(selected);
  return g;
}

// Integrate the motor's pitch envelope, including the pauses between revs.
// End on a whole turn so the original teeth line up exactly at rest.
function travel(seconds){
  let distance=0;
  for(let i=1;i<motorCurve.length;i++){
    const [t0,f0]=motorCurve[i-1],[t1,f1]=motorCurve[i];
    const dt=T.MathUtils.clamp(seconds-t0,0,t1-t0);
    const a=i===1?0:f0-32,b=f1-32;
    distance+=dt*(a+(b-a)*.5*dt/(t1-t0));
  }
  return distance;
}
const duration=motorCurve.at(-1)[0],total=travel(duration);

export function attachSaw(saw,play,draw,reduced){
  const rest=saw.position.clone();
  const center={value:rest.clone().add(hub)};
  const running={value:false};
  const rotor=new T.Group();
  rotor.name='锯片转轴';
  rotor.position.copy(hub);
  rotor.visible=false;
  const rim=rimGeometry(saw.geometry);
  function material(moving){
    const mat=saw.material.clone();
    mat.customProgramCacheKey=()=> 'saw-rim-'+moving;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{sawCenter:center,sawRunning:running,sawEdge:{value:edge},sawHub:{value:hub}});
      const declarations='varying vec3 bladePoint; varying float sourceSide; uniform vec2 sawEdge;\n';
      shader.vertexShader=declarations+'uniform vec3 sawCenter, sawHub;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        sourceSide=dot(position.yz-sawHub.yz,sawEdge);
        bladePoint=(modelMatrix*vec4(transformed,1.)).xyz-sawCenter;
      `);
      shader.fragmentShader=declarations+'uniform bool sawRunning;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float r=length(bladePoint.yz);
        bool exposed=dot(bladePoint.yz,sawEdge)>=0. && r>${radius} && r<.23 && bladePoint.x>.031;
        ${moving?'if(sourceSide<-.0004 || !exposed) discard;':'if(sawRunning && exposed) discard;'}
      `);
    };
    return mat;
  }
  const moving=material(true);
  saw.material=material(false);
  for(const angle of [0,Math.PI]){
    const half=new T.Mesh(rim,moving);
    half.position.copy(hub).negate().applyAxisAngle(new T.Vector3(1,0,0),angle);
    half.rotation.x=angle;
    half.raycast=()=>{}; // the original mesh remains the stable picking surface
    rotor.add(half);
  }
  saw.add(rotor);
  let start=null;
  function activate(){
    if(start!==null)return;
    play('saw');
    start=performance.now();
    draw();
  }
  function update(now){
    if(start===null)return false;
    const t=Math.max(0,(now-start)/1000);
    if(t>=duration){
      start=null;
      rotor.visible=running.value=false;
      rotor.rotation.x=0;
      saw.position.copy(rest);
      center.value.copy(rest).add(hub);
      return false;
    }
    rotor.visible=running.value=true;
    const turns=reduced.matches?1:4;
    rotor.rotation.x=turns*2*Math.PI*travel(t)/total;
    const shake=reduced.matches?0:.0016*Math.min(1,t*9,(duration-t)*3);
    saw.position.y=rest.y+shake*Math.sin(t*106);
    saw.position.z=rest.z+shake*.7*Math.sin(t*131);
    center.value.copy(saw.position).add(hub);
    return true;
  }
  return {activate,update};
}
