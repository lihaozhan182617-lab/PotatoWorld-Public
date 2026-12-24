// node tools/space-test.mjs
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {flightSpace} from '../src/flightSpace.js';
const chair={visible:true};
const world=flightSpace(chair);
function check(name,from,step,axis,expected){
 const p=new Vector3(...from);
 assert(world.safe(p),name+' start');
 world.move(p,...step);
 console.log(name,p.toArray());
 assert(world.safe(p)&&Math.abs(p[axis]-expected)<.0001,name);
}
check('bed side',[.4,.44,2],[-4,0,0],'x',.202);
check('bed above',[-1,1.2,1],[0,-4,0],'y',.85);
check('bed shelf gap',[-1,1,1],[0,0,-4],'z',.175);
check('shelf underside',[-1,1,.2],[0,2,0],'y',1.143);
check('shelf books',[-1,1.41,1],[0,0,-3],'z',.552);
check('table top',[.88,1.5,.615],[0,-3,0],'y',.911);
check('ceiling',[0,1,3],[0,3,0],'y',2.23);
check('floor',[0,1,3],[0,-3,0],'y',.17);
check('chair',[.88,.4,2.2],[0,0,-3],'z',1.695);
check('chair aisle',[1.395,.51,1.86],[0,0,-1.24],'z',.62);
check('turn under desk',[1.395,.51,.62],[-.52,0,0],'x',.875);
chair.visible=false;
check('popped chair leads under desk',[.88,.4,2.2],[0,0,-3],'z',.175);
check('desk underside',[.88,.4,.52],[0,3,0],'y',.557);
check('desk support',[.88,.4,.70],[-2,0,0],'x',.469);
check('bin',[.88,.3,.46],[2,0,0],'x',1.144);
check('under rock',[1,.4,2],[3,0,0],'x',1.585);
check('rock',[1,1.42,1.6],[3,0,0],'x',1.417);
check('guitar',[1,1.45,4],[2,0,0],'x',1.435);
check('door cabinet',[.9,.4,3],[0,0,3],'z',4.237);
check('mirror',[0,1.4,3],[-4,0,0],'x',-1.547);
check('door',[0,1.4,3],[0,0,4],'z',4.792);
let seed=87;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
const p=new Vector3(-.2483,1.42,3.9211),d=new Vector3(),cam=new Vector3();
chair.visible=true;
for(let i=0;i<24000;i++){
 const size=i%10===0?1.45:.145;
 world.move(p,size*rand(),size*rand(),size*rand());
 assert(world.safe(p),'player '+i+' '+p.toArray());
 d.set(rand(),rand(),rand()).normalize();
 const gap=world.cameraLimit(p,d,.75);
 cam.copy(p).addScaledVector(d,gap);
 assert(cam.x>=-1.657&&cam.x<=1.695&&cam.y>=.055&&cam.y<=2.386&&cam.z>=.065&&cam.z<=4.902,'camera '+i);
}
console.log('PASS 21 routes, 24000 seeded flight and camera steps');
