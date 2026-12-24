import {enterSchool,returnState} from '../maps.js';
import {createEclipse} from '../eclipse.js';
import {eyeHeight} from '../mirror.js';
import {exploration} from '../walk.js';
import {roomProps} from '../props.js';
import * as T from 'three';
import {createDetail} from './detail.js';
import {coverFor} from './catalog.js';
const clamp=T.MathUtils.clamp;
const easeOutCubic=t=>1-Math.pow(1-t,3);
const easeInOutCubic=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const views={
 drink:[.455,1.295,1.02,.464,.843,.482,64],
 tags:[.242,1.578,4.375,.19,1.53,4.997,57],
 mirror:[-.655,eyeHeight,2.956,-1.713,1.364,2.956,88],
 walk:[-.2483,eyeHeight,3.9211,.0684,1.10,3.08,99],
 cake:[1.254,1.20,.988,1.26,.755,.59,54],
 saw:[.296,1.447,4.195,1.657,1.45,3.979,77],
 room:[-.244,1.53,3.79,.074,1.245,2.804,86],
 lower:[-.89,1.43,1.59,-.88,1.42,.24,58],
 upper:[-1.017,1.766,1.104,-1.025,1.747,.215,55],
 rock:[.748,1.625,1.77,1.667,1.576,1.698,49]
};
const $=id=>document.getElementById(id);
export function reader({life,mirror,mac,camera,canvas,model,entries,defaults,draw,signal}){
 const places=$('places'),action=$('action'),label=$('label'),read=$('read');
 const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal});
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 ray.layers.enable(30);
 const targets=new Map();
 for(const e of entries)for(const m of e.meshes)targets.set(m,e);
 for(const m of mac?.target.meshes||[])targets.set(m,mac.target);
 const eclipse=createEclipse(signal,draw);
 const props=roomProps({life,model,camera,draw,signal,onEclipse(){
   menu(false);down=strum=null;
   if(walk.enabled)walk.suspend();
   eclipse.show();
 }});
 props.targets.set(mirror.frame,mirror.select);
 const special=props.special;
 for(const [mesh,resolve] of props.targets)targets.set(mesh,resolve);
 const books=[...targets.keys()];
 const obstacles=[];
 function indexMeshes(root){root.traverseVisible(o=>{
   if(o.isMesh&&!targets.has(o))obstacles.push([o,new T.Box3().setFromObject(o)]);
 })}
 indexMeshes(model);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let wasWalking=false,lastPick=0;
 let view='room',transition=null,hover=null,chosen=null,shown=null,down=null,strum=null;
 const detail=createDetail({defaults,onClose:reset,onPrev:()=>step(-1),onNext:()=>step(1),signal});
 function mode(){
   if(eclipse.open)return 'Eclipse';
   if(special.busy)return special.mode;
   if(mac?.busy)return 'Computer';
   if(chosen||detail.isOpen)return 'BookInteraction';
   return walk.enabled&&!transition?'Exploration':'Focus';
 }
 const walk=exploration({life,canvas,camera,model,draw,signal,mode,changeView,interact(){
   if(strum)return;
   const item=pick();
   if(item)choose(item);
 }});
 mirror.closet.attach(walk);
 function menu(open){
   $('drawer').hidden=!open;
   $('menuKey').setAttribute('aria-expanded',String(open));
 }
 listen($('discover'),'click',()=>{
   $('guide').open=true;menu(true);
   $('guide').scrollIntoView({block:'nearest'});
 });
 listen($('menuKey'),'click',()=>menu($('drawer').hidden));
 listen($('resume'),'click',()=>menu(false));
 listen($('quit'),'click',()=>menu(false));
 listen(document,'pointerdown',e=>{if(!places.contains(e.target))menu(false)});
 listen(places,'click',e=>{
   if(e.target.closest('.spots button:not([data-phase]),#explore'))menu(false);
 });
 places.addEventListener('click',e=>{
   if(!walk.enabled||!e.target.closest('.spots button:not([data-phase])'))return;
   if(e.target.closest('[data-view]'))walk.stop(false);
 },{capture:true,signal});
 listen(window,'keydown',e=>{
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!['Exploration','Focus'].includes(mode()))return;
   if(e.code==='Escape'){
     const dismissed=!$('drawer').hidden||document.body.classList.contains('clean');
     menu(false);document.body.classList.remove('clean');
     if(dismissed)e.preventDefault();
   }
   if(e.code==='KeyH'&&(!walk.enabled||walk.walking())){document.body.classList.toggle('clean');menu(false)}
   if(e.code==='Tab'){
     e.preventDefault();document.body.classList.remove('clean');
     const opening=$('drawer').hidden;
     if(walk.enabled){
       if(opening)walk.release();else walk.lock();
     }
     menu(opening);draw();
   }
   if((walk.walking()||view==='mirror')&&['KeyG','KeyJ'].includes(e.code)){
     life.effect(e.code==='KeyG'?'wave':'face');
   }
 });
 listen(document,'pointerlockchange',()=>{if(!document.pointerLockElement)document.body.classList.remove('clean')});
 const explore=$('explore');
 listen(explore,'click',()=>{
   if(!transition&&!walk.enabled&&mode()==='Focus')walk.start(view);
 });
 function step(delta){
   open(entries[(entries.indexOf(shown)+delta+entries.length)%entries.length]);
 }
 function open(e){
   if(!e)return;
   life.earn('book');shown=e;
   detail.open({...e.book,cover:coverFor(e)},e.info);
   action.hidden=true;places.hidden=true;
 }
 function reset(){
   detail.close();shown=null;chosen=null;action.hidden=true;places.hidden=false;
   setHover(null);canvas.focus({preventScroll:true});draw();
 }
 function setHover(e){
   hover=e;canvas.style.cursor=e?'pointer':'';
   label.hidden=!e||!!chosen;
   if(e)label.textContent=e.book.title;
   draw();
 }
 function aim(event){
   if(event){
     const r=canvas.getBoundingClientRect();
     ndc.set(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height);
   }else ndc.set(0,0);
   const arm=!event&&walk.enabled?camera.position.distanceTo(walk.body):0;
   ray.near=arm*.9;
   ray.far=event?Infinity:3.3+arm;
   ray.setFromCamera(ndc,camera);
 }
 function pick(event){
   aim(event);
   const hit=ray.intersectObjects(chosen?chosen.meshes:books,false).find(h=>h.object.visible);
   if(!hit)return null;
   const p=new T.Vector3();
   for(const [m,b] of obstacles){
     if(!ray.ray.intersectBox(b,p)||p.distanceTo(ray.ray.origin)>hit.distance)continue;
     const block=ray.intersectObject(m,false)[0];
     if(block && block.distance<hit.distance-.001)return null;
   }
   const target=targets.get(hit.object);
   if(!event&&hit.point.distanceTo(walk.body)>2.25&&!entries.includes(target))return null;
   return props.targets.has(hit.object)?target(hit):target;
 }
 function enterDevice(device){
   if(special.busy||mac?.busy||transition||chosen||detail.isOpen)return;
   down=null;setHover(null);
   for(const e of entries){
     e.pull=e.sel=0;e.group.position.copy(e.base);e.group.quaternion.copy(e.rotation);
   }
   $('flavors').hidden=true;walk.suspend();device.enter();
 }
 const computerButton=$('mac-enter');
 computerButton.disabled=!mac;
 listen(computerButton,'click',()=>enterDevice(mac));
 if(mac && new URLSearchParams(location.search).get('device')==='mac'){
   requestAnimationFrame(()=>enterDevice(mac));
 }
 function choose(e){
   if(special.busy)return;
   if(e&&walk.walking()){life.effect('reach');walk.showHint(null);lastPick=-Infinity}
   if(e?.exclusive){menu(false);down=null;walk.suspend();$('flavors').hidden=true}
   if(e?.activate){setHover(null);e.activate();return}
   if(mac && e===mac.target)return enterDevice(mac);
   if(!e)return reset();
   if(e===chosen)return open(e);
   walk.suspend();chosen=e;setHover(null);places.hidden=true;action.hidden=false;
   read.textContent=e.book.title+'　·　查看详情';draw();
 }
 function shortcut(item){
   if(!transition&&!chosen&&!detail.isOpen&&!mac?.busy&&!special.busy&&(!walk.enabled||!walk.walking()))choose(item);
 }
 listen($('headset'),'click',()=>shortcut(special.listen));
 listen($('mouseStory'),'click',()=>shortcut(special.rat));
 Array.from($('flavors').children).forEach((button,i)=>listen(button,'click',()=>shortcut(special.options[i]())));
 function changeView(key){
   strum=null;down=null;
   if(special.busy||mac?.busy||chosen||detail.isOpen)return;
   setHover(null);view=key;
   for(const b of places.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===key));
   const [x,y,z,a,b,c,fov]=views[key];
   const position=new T.Vector3(x,y,z);
   const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,new T.Vector3(a,b,c),camera.up));
   transition={from:camera.position.clone(),q:camera.quaternion.clone(),position,rotation,
     start:performance.now(),fov,old:horizontal};
   draw();
 }
 let horizontal=views.room[6];
 camera.position.fromArray(views.room);camera.lookAt(...views.room.slice(3,6));
 places.hidden=false;places.querySelector("[data-view]").setAttribute('aria-pressed','true');
 canvas.tabIndex=0;
 const params=new URLSearchParams(location.search);
 function goSchool(){
   if(transition||!['Focus','Exploration'].includes(mode()))return;
   const state={view,position:camera.position.toArray(),rotation:camera.quaternion.toArray(),
     walk:walk.snapshot(),lights:life.lighting.snapshot(),qa:new URLSearchParams(location.search).has('qa')};
   walk.release();menu(false);enterSchool(state);
 }
 listen($('school'),'click',goSchool);
 const restored=returnState(params,views);
 if(restored){
   view=restored.view;horizontal=views[view][6];
   camera.position.fromArray(restored.position);camera.quaternion.fromArray(restored.rotation);
   life.lighting.restore(restored.lights);walk.restore(restored.walk);
   for(const b of places.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
 }
 if(!restored&&!params.has('device')&&['lower','upper','rock','cake','saw','drink','tags','mirror'].includes(params.get('view')))changeView(params.get('view'));
 listen(places,'click',e=>{const viewKey=e.target.closest('[data-view]')?.dataset.view;if(viewKey)changeView(viewKey)});
 listen(read,'click',()=>open(chosen));listen($('return'),'click',reset);
 function sweep(event){
   if(!strum)return;
   aim(event);
   const lane=props.lane(ray.ray);
   if(lane===null){strum.last=null;return}
   const next=clamp(Math.round(lane),-1,6);
   const last=strum.last;
   if(last===null){
     if(next>=0&&next<=5)props.pluck(next);
   }else if(next!==last){
     const direction=Math.sign(next-last);
     let delay=0;
     for(let i=last+direction;i!==next+direction;i+=direction){
       if(i>=0&&i<=5){props.pluck(i,delay);delay+=.016}
     }
   }
   strum.last=next;
 }
 function cancelPointer(){strum=null;down=null;setHover(null)}
 listen(window,'blur',cancelPointer);
 listen(document,'pointerlockchange',cancelPointer);
 listen(canvas,'pointerdown',e=>{
   if(special.busy||mac?.busy||e.button!==0||!e.isPrimary||transition||detail.isOpen)return;
   if(walk.enabled&&!chosen&&!walk.walking())return;
   const locked=walk.walking();
   const hit=pick(locked?null:e);
   const lane=props.lane(ray.ray);
   if(hit?.string!==undefined||(!hit&&view==='saw'&&lane!==null)){
     strum={last:hit?.string??clamp(Math.round(lane),-1,6),id:e.pointerId};
     if(hit)hit.activate();
     if(!locked)canvas.setPointerCapture(e.pointerId);
     return;
   }
   if(locked){if(hit)choose(hit);return}
   down=[e.clientX,e.clientY,e.pointerId];canvas.setPointerCapture(e.pointerId);
 });
 listen(canvas,'pointermove',e=>{
   if(strum){
     if(!(e.buttons&1))cancelPointer();
     else if(!walk.walking())sweep(e);
     return;
   }
   if(walk.enabled&&!chosen)return;
   if(special.busy||mac?.busy||down||transition||detail.isOpen||e.pointerType==='touch')return;
   const item=pick(e);
   if(item!==hover)setHover(item);
   if(item&&!label.hidden){
     const margin=label.offsetWidth/2+10;
     label.style.left=clamp(e.clientX,margin,innerWidth-margin)+'px';
     label.style.top=(e.clientY<65?e.clientY+20:e.clientY-51)+'px';
   }
 });
 listen(canvas,'pointerleave',()=>setHover(null));
 listen(canvas,'pointercancel',cancelPointer);
 listen(canvas,'pointerup',e=>{
   if(strum?.id===e.pointerId){
     if(!walk.walking())sweep(e);
     strum=null;setHover(null);return;
   }
   if(special.busy||mac?.busy||!down||down[2]!==e.pointerId)return;
   const [x,y]=down;down=null;
   if(!transition&&!detail.isOpen&&Math.hypot(e.clientX-x,e.clientY-y)<=6)choose(pick(e));
 });
 listen(window,'keydown',e=>{
   if(eclipse.open)return;
   if(special.busy){if(e.key==='Escape'){e.preventDefault();special.finish()}return}
   if(mac?.busy||(walk.enabled&&!chosen))return;
   if(e.key==='Escape'&&!e.defaultPrevented){if(chosen)reset();else if(view!=='room')changeView('room')}
   if(detail.isOpen){
     if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
     if(e.key==='Tab'){
       const buttons=Array.from($('detail').querySelectorAll('button'));
       e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?2:1))%3].focus();
     }
   }else if(e.key==='Enter'&&chosen&&e.target.tagName!=='BUTTON')open(chosen);
 });
 function update(dt,aspect,now){
   if(special.busy)return special.update(now,aspect);
   $('flavors').hidden=view!=='drink'||!!chosen||!!transition;
   if(transition){
     const t=transition,k=reduced.matches?1:clamp((now-t.start)/620,0,1),a=easeInOutCubic(k);
     camera.position.lerpVectors(t.from,t.position,a);camera.quaternion.slerpQuaternions(t.q,t.rotation,a);
     horizontal=T.MathUtils.lerp(t.old,t.fov,a);
     if(k===1)transition=null;
   }
   places.hidden=walk.enabled&&$('drawer').hidden||!!chosen;
   explore.hidden=walk.enabled;
   explore.disabled=!!transition;
   const moving=walk.update(now);
   camera.aspect=aspect;
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(horizontal*Math.PI/360)/Math.min(1.65,Math.max(view==='room' ? .88 : .38,aspect))));
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   const acting=special.tick(now);
   let active=props.update(now)||acting||!!transition||moving;
   if(walk.walking()&&(active||!wasWalking||now-lastPick>180)){lastPick=now;if(strum)sweep(null);walk.showHint(pick())}
   wasWalking=walk.walking();
   for(const e of entries){
     const pull=hover===e&&!chosen?1:0,sel=chosen===e?1:0;
     if(!pull&&!sel&&!e.sel&&!e.pull)continue;
     e.pull+=(pull-e.pull)*(reduced.matches?1:Math.min(1,dt*12));
     e.sel+=(sel-e.sel)*(reduced.matches?1:Math.min(1,dt*4.2));
     if(Math.abs(sel-e.sel)<.0005)e.sel=sel;
     if(Math.abs(pull-e.pull)<.0005)e.pull=pull;
     if(sel!==e.sel||pull!==e.pull)active=true;
     const s=easeOutCubic(e.sel),rot=easeInOutCubic(clamp((e.sel-.2)/.8,0,1));
     const out=new T.Vector3(0,0,1).applyQuaternion(e.rotation);
     const distance=Math.max(e.height/.57,e.depth/(aspect*.68))/(2*Math.tan(camera.fov*Math.PI/360));
     const dest=new T.Vector3(0,0,-distance).applyMatrix4(camera.matrixWorld);
     const extracted=e.base.clone().addScaledVector(out,e.depth+.075);
     const pos=e.group.position.copy(e.base);
     if(s<.24)pos.lerp(extracted,s/.24);else pos.copy(extracted).lerp(dest,(s-.24)/.76);
     pos.addScaledVector(out,.035*e.pull*(1-s));pos.y+=.004*e.pull*(1-s);
     const face=camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.05,-e.sign*Math.PI/2,0)));
     e.group.quaternion.copy(e.rotation).slerp(face,rot);
   }
   computerButton.disabled=!mac||!!transition;
   canvas.dataset.state=transition?'moving':chosen?'selected':active?'returning':'idle';
   canvas.dataset.view=view;
   return active;
 }
 return {update,mode,walk,special,addDecor(root){
   const school=root.getObjectByName('学校');
   if(school?.isMesh){
     // The open windows leave holes at the centre. Use a pick-only volume.
     school.geometry.computeBoundingBox();
     const box=school.geometry.boundingBox;
     const size=box.getSize(new T.Vector3());
     const proxy=new T.Mesh(new T.BoxGeometry(size.x*.82,size.y*.94,size.z*.82),new T.MeshBasicMaterial());
     proxy.name='学校入口';proxy.layers.set(30);box.getCenter(proxy.position);
     school.add(proxy);proxy.updateWorldMatrix(true,false);
     const entry={book:{title:'学校 · 进入云朵学园'},activate:goSchool};
     for(const mesh of [school,proxy]){targets.set(mesh,entry);books.push(mesh)}

   }
   indexMeshes(root);walk.addObstacles(root);
 }};
}





