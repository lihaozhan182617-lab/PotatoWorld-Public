import * as T from '../public/school/vendor/three.module.min.js'
import {world,vec} from '../public/school/break.js'
import assert from 'node:assert/strict'
const w=world(new T.Scene()),d=vec(0,0,-1)
function wall(i,mat='墙'){
 const g=new T.BoxGeometry(2,2,1).toNonIndexed().translate(5*i,3,0)
 g.setAttribute('color',new T.BufferAttribute(new Float32Array(108).fill(1),3))
 g.computeBoundingBox()
 const c={box:g.boundingBox.clone(),mat,first:0,end:36}
 w.add(g,[c],'test')
 return c
}
const hidden=wall(-1,'内')
assert.equal(w.cast(vec(-5,3,4),d,10),null)
const cells=Array.from({length:126},(_,i)=>wall(i))
for(const c of cells)w.hit({c,p:c.center},d,5,.1)
assert.equal(w.stats.bodies,125)
assert.equal(w.stats.pending,1)
const h=w.cast(vec(625,3,4),d,10)
assert.equal(h.c,cells[125])
w.hit(h,d,5,.1)
assert.equal(w.stats.pending,1)
for(let i=0;i<510&&w.stats.pending;i++)w.step(1/60)
assert.equal(w.stats.broken,126)
assert.equal(w.stats.pending,0)
w.reset()
assert.equal(w.stats.broken+w.stats.pending+w.stats.rest+w.stats.bodies,0)
assert.ok(w.cast(vec(625,3,4),d,10))
console.log('PASS hidden, cap, collision, deduplication, drain, reset')
