// Gameplay strengths, not engineering values. One unit is a glancing blow.
const strengths={column:6,beam:5,slab:4,hall:4,header:3,panel:2,sill:2,wall:2}
export function strength(c,material=c.mat){
 if(c.block)return strengths[c.block.role]??3
 if('窗玻'.includes(material))return 1
 if('砖瓦木'.includes(material))return 2
 if('铝金石'.includes(material))return 4
 return 3
}

// The generator lists supports before their loads. Resolve a damaged wing
// bottom-up once per simulation tick. Facades follow the nearest floor bay.
export function buildFrame(b){
 const {sideways,elevations,kind}=b.plan
 const along=sideways?'z':'x',across=sideways?'x':'z'
 const middle=b.bounds.getCenter(b.cells[0].center.clone())[across]
 const side=c=>Math.sign(c.center[across]-middle)
 const decks=elevations.map(()=>[])
 const frame=[],skin=[]
 const regular=kind==='classroom'||kind==='dorm'
 for(const c of b.cells){
  if(!c.block){skin.push(c);continue}
  const {role,level,supports}=c.block
  let base=supports.map(i=>b.cells[i])
  if(role==='slab'||role==='hall')decks[level].push(c)
  if(role==='slab'||(regular&&role==='column')){
   const same=base.filter(p=>p.block.role!=='hall'&&side(p)===side(c))
   if(same.length)base=same
  }
  c.base=base
  frame.push(c)
 }
 for(const c of skin){
  const level=Math.max(0,elevations.findLastIndex(y=>y<=c.center.y+.12))
  let nearest=null,score=Infinity
  for(const slab of decks[level]){
   const s=slab.box.distanceToPoint(c.center)+.03*slab.center.distanceTo(c.center)
   if(s<score){score=s;nearest=slab}
  }
  c.base=nearest?[nearest]:[]
 }
 return {ordered:frame.concat(skin),across,along,middle}
}

export function unsupported(b){
 const failed=[]
 for(const c of b.frame.ordered){
  if(c.state>=3||c.failing||!c.base.length)continue
  if(c.base.some(s=>s.state<3&&!s.failing))continue
  c.failing=true
  failed.push(c)
 }
 return failed
}
