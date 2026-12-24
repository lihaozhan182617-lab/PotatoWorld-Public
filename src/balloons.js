import * as T from 'three';
// The chair in room33 is one welded mesh. Sort triangles once along the
// seams of its balloons. Advancing drawRange removes a part without debris.
function section(y,z,green){
 if(y>.349)return 0; // curved cream rail
 if(!green)return 4; // frame and legs
 if(z<-.183)return 1;
 if(z<.056)return 2;
 return 3;
}
export function balloonChair(chair,play,draw){
 const g=chair.geometry;
 const p=g.attributes.position,idx=g.index.array;
 // Sample the baked colour once to separate green tubes from the white
 // braces where both are welded into the same triangles.
 const uv=g.attributes.uv,image=chair.material.map.image;
 const canvas=document.createElement('canvas');
 const size=canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0,size,size);
 const rgb=ctx.getImageData(0,0,size,size).data;
 function green(a,b,c){
   const u=(uv.getX(a)+uv.getX(b)+uv.getX(c))/3;
   const v=(uv.getY(a)+uv.getY(b)+uv.getY(c))/3;
   const i=4*(Math.floor(v*size)%size*size+Math.floor(u*size)%size);
   return rgb[i+1]>rgb[i]*1.25&&rgb[i+1]>rgb[i+2]*1.22;
 }
 const parts=[[],[],[],[],[]];
 for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2];
   const group=section(
     (p.getY(a)+p.getY(b)+p.getY(c))/3,(p.getZ(a)+p.getZ(b)+p.getZ(c))/3,green(a,b,c));
   parts[group].push(a,b,c);
 }
 let offset=0;
 const ends=parts.map(part=>{
   idx.set(part,offset);
   offset+=part.length;
   return offset;
 });
 g.index.needsUpdate=true;
 // Retain the original picking silhouette between pops, including the gaps.
 const raycast=chair.raycast;
 chair.raycast=function(ray,hits){
   if(!this.visible)return;
   const {start,count}=g.drawRange;
   g.setDrawRange(0,idx.length);
   try{raycast.call(this,ray,hits)}finally{g.setDrawRange(start,count)}
 };
 // Rounded ends behind the former backrest junctions.
 const endsGroup=new T.Group();
 const cap=new T.SphereGeometry(1,12,8);
 for(const side of [-1,1]){
   // Inner surfaces exposed when the green cushions pop.
   const tube=(a,b,r,color)=>{
     const m=new T.Mesh(new T.CapsuleGeometry(r,a.distanceTo(b),5,12),new T.MeshLambertMaterial({color}));
     m.position.lerpVectors(a,b,.5);
     m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
     endsGroup.add(m);
   };
   tube(new T.Vector3(side*.234,-.014,-.315),new T.Vector3(side*.151,-.044,.253),.055,0xfff6e2);
   tube(new T.Vector3(side*.345,-.22,-.291),new T.Vector3(side*.339,.32,-.30),.049,0x533627);
   for(const [x,z,w,d,color] of [[.337,-.299,.058,.057,0x543322],[.054,.352,.052,.061,0x34373b]]){
     const m=new T.Mesh(cap,new T.MeshLambertMaterial({color}));
     m.position.set(side*x,.338,z);
     m.scale.set(w,.052,d);
     endsGroup.add(m);
   }
 }
 chair.add(endsGroup);endsGroup.visible=false;
 let stage=0;
 const actions=ends.map((end,i)=>({
   book:{title:'气球椅 · 戳破第 '+(i+1)+' 组 / 5'},
   activate(){
     if(stage!==i)return;
     play('pop');
     g.setDrawRange(end,idx.length-end);
     stage++;
     endsGroup.visible=chair.visible=stage<ends.length;
     draw();
   }
 }));
 return ()=>actions[stage]||null;
}
