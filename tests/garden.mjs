import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,engine,pack} from '../dist/world.js'
import {History} from '../dist/temporal.js'
import {subjectBase,buildSubject} from '../dist/subjects.js'
import {stepGarden,plants,grabBloom} from '../dist/garden.js'
import {linkTo,restoreLink} from '../dist/share.js'
const s=generate(7,7707),base=subjectBase(s),b=plants(s,base)
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
function render(s){
 const g=buildSubject(s)
 e.upload(g.static,g.dynamic);e.set(pack(s));e.render(96,64,0,64,0,1)
 const result=e.pixels.slice(0,96*64*3)
 assert(result.every(Number.isFinite)&&result.some(x=>x>.1))
 return result
}
const ref=render(s)
const h=new History(),device={}
assert(!h.write(pack(s),s,1920,1080,device,11))
assert.equal(b.points.length,306)
const hand=grabBloom(s,base,455,293,1080,600)
assert.equal(hand.i,0)
hand.move(380,120)
const other=structuredClone(s)
let hits=0,worst=0,dist=0
function check(){
 const {points:p}=b
 assert(p.every(Number.isFinite))
 for(let i=0;i<17;i++){
   const a=18*i
   for(let j=15;j<18;j++)assert.equal(p[a+j],base.rest[a+j])
   for(let j=0;j<5;j++){
     const k=a+3*j
     const len=Math.hypot(p[k]-p[k+3],p[k+1]-p[k+4],p[k+2]-p[k+5])
     dist=Math.max(dist,Math.abs(len-base.lengths[i*5+j]))
   }
   for(let j=i+1;j<17;j++){
     const k=18*j
     const len=Math.hypot(p[k]-p[a],p[k+1]-p[a+1],p[k+2]-p[a+2])
     worst=Math.max(worst,base.flowers[i].radius+base.flowers[j].radius-len)
   }
 }
}
for(let i=0;i<25;i++){
 hits+=stepGarden(s,base,1/30,hand);check()
 for(let j=0;j<3;j++)stepGarden(other,base,1/90,hand)
}
assert.deepEqual(b.points,other.blooms.points)
assert(hits>0&&Math.abs(b.points[0]-base.rest[0])>.045)
const moved=render(s),freeze=structuredClone(s)
assert.notDeepEqual(ref,moved)
assert.deepEqual(moved,render(freeze))
const link=linkTo(s,'https://example.com/flowers.html')
const saved=restoreLink(generate(7,s.seed),new URL(link).hash)
assert.deepEqual(saved.blooms.points,b.points)
assert.deepEqual(saved.blooms.prev,b.prev)
assert.deepEqual(render(saved),render(s))
b.gust=1.05
let frame=pack(s)
assert(!h.write(frame,s,1920,1080,device,500))
stepGarden(s,base,1/60)
frame=pack(s)
assert(h.write(frame,s,1920,1080,device,517))
assert(Math.abs(frame[128]-b.points[0]+freeze.blooms.points[0])<.000001)
assert(frame.subarray(128,179).some(x=>Math.abs(x)>.00001))
s.wind=0
for(let i=0;i<310;i++){stepGarden(s,base,1/60);check()}
const speed=Math.max(...b.points.map((v,i)=>Math.abs(v-b.prev[i])*90))
console.log('contacts',hits,'max head overlap (m)',worst,'max length error (m)',dist,'settled speed (m/s)',speed)
assert(worst<.001&&dist<.006&&speed<.005)
assert.deepEqual(moved,render(freeze))
console.log('Fixed steps, grab, recovery, rooted stems, refit, capture, motion vectors and shared pose passed')
