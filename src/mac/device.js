import * as T from 'three';
import {desktop} from './desktop.js';
import './desktop.css';

// room33's exporter flattened the MacBook assembly. All its parts share one pivot.
function measure(model){
  const display=model.getObjectByName('IcBMnlsGrUWaSql');
  if(!display)return null;
  const meshes=[];
  model.traverseVisible(m=>{
    if(m.isMesh && m.position.distanceToSquared(display.position)<1e-10)meshes.push(m);
  });
  const attr=display.geometry.attributes.position;
  const points=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(display.matrixWorld));
  const bounds=new T.Box3().setFromPoints(points);
  const center=bounds.getCenter(new T.Vector3());
  const size=bounds.getSize(new T.Vector3());
  const right=new T.Vector3(size.x,0,0);
  const up=new T.Vector3(0,size.y,-size.z);
  const normal=new T.Vector3().crossVectors(right,up).normalize();
  const topLeft=center.clone().addScaledVector(right,-.5).addScaledVector(up,.5);
  return {meshes,center,normal,topLeft,right,up};
}

export function macBook({model,camera,canvas,draw,entries,signal}){
  const screen=measure(model);
  if(!screen)return null;
  const {meshes,center,normal,topLeft,right,up}=screen;
  const target={meshes,book:{title:'MacBook · 打开桌面'}};
  const layer=document.createElement('dialog');
  layer.id='computer';
  layer.setAttribute('aria-label','MacBook 工作空间');
  layer.innerHTML='<div class="display"></div><button type="button" class="leave">← 返回房间</button>';
  document.body.append(layer);
  const surface=layer.querySelector('.display');
  const leave=layer.querySelector('.leave');
  const places=document.getElementById('places');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let phase='room',progress=0,last=0,saved,ui;
  const duration=1250;
  const distance=.47;
  const eye=center.clone().addScaledVector(normal,distance);

  function state(value){
    phase=value;
    document.body.dataset.device=value;
    surface.inert=value!=='desktop';
  }
  function enter(){
    if(phase!=='room')return;
    ui??=desktop(surface,entries);
    saved={p:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov,aspect:camera.aspect};
    places.hidden=true;
    state('entering');
    layer.showModal();
    ui.start();
    last=performance.now();
    draw();
  }
  function exit(){
    if(phase==='room'||phase==='leaving')return;
    state('leaving');
    last=performance.now();
    draw();
  }
  function finish(){
    camera.position.copy(saved.p);camera.quaternion.copy(saved.q);
    camera.aspect=saved.aspect;camera.fov=saved.fov;camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ui.stop();layer.close();
    places.hidden=false;
    state('room');
    canvas.focus({preventScroll:true});
    draw();
  }
  // Project the display plane in homogeneous coordinates. CSS handles both
  // perspective division and pointer-coordinate inversion during the approach.
  function project(width,height){
    const w=width<650?640:1040,h=w*up.length()/right.length();
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    function column(v,isPoint){
      const p=new T.Vector4(v.x,v.y,v.z,isPoint).applyMatrix4(vp);
      return [(p.x+p.w)*width/2,(p.w-p.y)*height/2,0,p.w];
    }
    const x=column(right.clone().divideScalar(w),0);
    const y=column(up.clone().divideScalar(-h),0);
    const origin=column(topLeft,1);
    const m=[...x,...y,0,0,1,0,...origin].map(a=>a/origin[3]);
    surface.style.width=w+'px';surface.style.height=h+'px';
    surface.style.transform='matrix3d('+m.join(',')+')';
    surface.classList.toggle('compact',w===640);
  }
  function update(now,width,height){
    const elapsed=Math.max(0,now-last);last=now;
    if(phase!=='desktop'){
      const step=reduced.matches?1:elapsed/duration;
      progress=T.MathUtils.clamp(progress+(phase==='entering'?step:-step),0,1);
      if(progress===0 && phase==='leaving'){finish();return false}
      if(progress===1 && phase==='entering')state('desktop');
    }
    const t=progress*progress*(3-2*progress);
    const aspect=width/height;
    const frameHeight=Math.max(up.length()/.82,right.length()/(aspect*.915));
    const fov=T.MathUtils.radToDeg(2*Math.atan(frameHeight/(distance*2)));
    // Use logarithmic distance and focal length to avoid a last-moment zoom spike.
    const ratio=distance/saved.p.distanceTo(center);
    const travel=Math.abs(ratio-1)<.001?t:(1-ratio**t)/(1-ratio);
    camera.position.lerpVectors(saved.p,eye,travel);
    camera.position.y+=Math.sin(Math.PI*t)*.14;
    const aim=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position,center,camera.up));
    camera.quaternion.slerpQuaternions(saved.q,aim,T.MathUtils.smoothstep(t,0,.82));
    camera.aspect=aspect;
    const angle=v=>Math.tan(v*Math.PI/360);
    camera.fov=360/Math.PI*Math.atan(angle(saved.fov)**(1-t)*angle(fov)**t);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    const brightness=T.MathUtils.smoothstep(progress,.58,.98);
    surface.style.opacity=brightness;
    surface.style.filter=brightness===1?'none':'brightness('+(brightness*.77+.23)+')';
    if(brightness>0)project(width,height);
    return phase!=='desktop';
  }
  leave.onclick=exit;
  layer.addEventListener('cancel',e=>{e.preventDefault();exit()});
  layer.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();exit()}
  });
  signal.addEventListener('abort',()=>{ui?.stop();layer.remove()},{once:true});
  return {target,enter,update,screen,get busy(){return phase!=='room'}};
}

