import {Box3,Vector3,Ray,MathUtils} from 'three';

// Measured room33 world coordinates in metres. Preserve usable vertical gaps.
const room=new Box3(new Vector3(-1.712,0,.01),new Vector3(1.75,2.44,4.957));
const boxes=[
 // x0, x1, y0, y1, z0, z1
 [-1.69,.037,0,.68,0,2.61],[-1.68,-.09,.68,.759,0,.67],
 [.136,1.79,.677,.741,0,.878],[.166,.304,0,.694,.669,.796],
 [.229,.47,.412,.69,0,.349],[1.586,1.87,.265,.867,.349,.826],
 [1.309,1.553,0,.286,.405,.65],
 [.69,1.051,.741,.974,.148,.423],[.175,.41,.741,1.012,.24,.469],
 [.16,.44,.741,.855,.526,.75],[1.38,1.61,.741,1.23,.10,.33],
 [.51,.63,.74,.86,.537,.685],[1.12,1.453,.74,.818,.431,.764],
 [.667,1.273,0,.524,4.402,5.04],[1.517,1.75,0,.828,3.9,5.04],
 [1.593,1.78,.89,1.23,1.84,2.377],[1.582,1.78,1.335,1.72,1.357,2.041],
 [1.61,1.78,1.69,2.104,2,2.364],[1.60,1.76,.917,2.01,3.79,4.26],
 [-1.55,-.206,1.263,1.54,0,.387],[-1.677,-.735,1.601,1.934,0,.374],
 [-1.44,-1.264,1.93,2.18,.12,.26],[-.74,-.25,1.60,1.80,0,.31],
 [1.486,1.76,.815,1.023,.949,1.183],[1.64,1.76,1.095,1.39,.82,1.055],
 [-.255,.225,2.35,2.45,2.745,3.225],[-1.588,-1.182,0,.216,4.489,4.892],
 [1.339,1.644,0,.373,4.65,4.953]
];
// Use the transformed vertices. The rotated local bounding box closes the right aisle.
const chairBounds=[.586,1.205,0,.72,.90,1.53];
const axes=['x','y','z'];
const eps=1e-7;
function bounds(row,pad,below,above){
 const [x,X,y,Y,z,Z]=row;
 return new Box3(new Vector3(x-pad,y-above,z-pad),new Vector3(X+pad,Y+below,Z+pad));
}
export function flightSpace(chair){
 const player=boxes.concat([chairBounds]).map(row=>bounds(row,.165,.17,.12));
 const lens=boxes.concat([chairBounds]).map(row=>bounds(row,.052,.052,.052));
 const count=()=>boxes.length+Number(!!chair?.visible);
 const limits=room.clone();
 limits.min.add(new Vector3(.165,.17,.165));
 limits.max.sub(new Vector3(.165,.12,.165));
 const cameraRoom=room.clone().expandByScalar(-.055);
 const sight=new Ray(),point=new Vector3();
 function advance(p,axis,b,c,delta){
   if(!delta)return;
   let next=MathUtils.clamp(p[axis]+delta,limits.min[axis],limits.max[axis]);
   for(let i=0;i<count();i++){
     const {min,max}=player[i];
     if(p[b]<=min[b]+eps||p[b]>=max[b]-eps||p[c]<=min[c]+eps||p[c]>=max[c]-eps)continue;
     if(p[axis]<=min[axis]+eps&&next>min[axis])next=min[axis];
     if(p[axis]>=max[axis]-eps&&next<max[axis])next=max[axis];
   }
   p[axis]=next;
 }
 // Sweep along each axis, limiting the length of diagonal steps near corners.
 function move(p,x,y,z){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))/.032));
   for(let i=0;i<n;i++){
     advance(p,'x','y','z',x/n);
     advance(p,'z','x','y',z/n);
     advance(p,'y','x','z',y/n);
   }
 }
 function cameraLimit(origin,dir,length){
   sight.set(origin,dir);
   if(!cameraRoom.containsPoint(origin))return 0;
   if(sight.intersectBox(cameraRoom,point))length=Math.min(length,origin.distanceTo(point));
   for(let i=0;i<count();i++){
     if(lens[i].containsPoint(origin))return 0;
     if(sight.intersectBox(lens[i],point))length=Math.min(length,origin.distanceTo(point));
   }
   return Math.max(0,length-.002);
 }
 function safe(p){
   if(!limits.containsPoint(p))return false;
   for(let i=0;i<count();i++){
     const {min,max}=player[i];
     if(axes.every(k=>p[k]>min[k]+eps&&p[k]<max[k]-eps))return false;
   }
   return true;
 }
 return {move,cameraLimit,safe};
}
