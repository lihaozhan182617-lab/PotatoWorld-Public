// Approximate the bounds of the campus paving batch and the surrounding grass.
export const campusFloor={x:427.5,z:410,center:254.5,top:.33,base:-31.53125}
export function floorAt({x,z}){
 const f=campusFloor
 return Math.abs(x)<=f.x&&Math.abs(z-f.center)<=f.z?f.top:f.base
}
