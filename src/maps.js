const key='room33-return-v1'
export const maps={room:'./room.html',school:'./school/index.html'}
let leaving=false
export async function enterSchool(state){
 if(leaving)return
 leaving=true
 try{
  sessionStorage.setItem(key,JSON.stringify(state))
  const response=await fetch(maps.school,{signal:AbortSignal.timeout(8000)})
  if(!response.ok||!(await response.text()).includes('id="albumKey"'))throw Error()
  location.replace(maps.school)
 }catch{
  leaving=false
  try{sessionStorage.removeItem(key)}catch{}
  alert('无法进入校园，请检查浏览器会话存储和校园文件后重试。')
 }
}
export function returnState(params,views){
 if(params.get('return')!=='school')return
 try{
  const state=JSON.parse(sessionStorage.getItem(key))
  sessionStorage.removeItem(key)
  history.replaceState(null,'',maps.room+(state?.qa?'?qa':''))
  const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
  if(!state||!Object.hasOwn(views,state.view)||!finite(state.position,3)||!finite(state.rotation,4))return
  const w=state.walk
  if(w&&(!finite(w.p,3)||!finite([w.yaw,w.pitch,w.boom,w.gap,w.lift,w.altitude,w.landing??0],7)||!Object.hasOwn(views,w.prior)))return
  return state
 }catch{return null}
}
