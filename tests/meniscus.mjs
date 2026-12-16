import assert from 'node:assert/strict'
import {beads,tracks} from '../dist/meniscus.js'

const seed=13130
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} differs from ${b}`)
const volume=({rx,ry,h})=>Math.PI*h*(3*rx*ry+h*h)/6
const sum=caps=>caps.reduce((v,d)=>v+volume(d),0)
const biggest=caps=>caps.reduce((a,b)=>volume(a)>volume(b)?a:b)
function check(caps){
 assert(caps.length<=6400)
 const sorted=[...caps].sort((a,b)=>(a.x-a.rx)-(b.x-b.rx))
 for(let i=0;i<sorted.length;i++){
   const a=sorted[i],{h,rx,ry,sx,sy}=a
   assert(Object.values(a).every(Number.isFinite))
   assert(h>0&&h<=.99*Math.min(rx,ry))
   // Affine shear cannot project any point on a cap outside the base.
   const q=h/Math.sqrt(rx*ry)
   assert(Math.hypot(sx/rx,sy/ry)*Math.sqrt(rx*ry)<(1-q*q)/(2*q))
   // A separating plane must exist between every pair of footprints.
   for(let j=i+1;j<sorted.length;j++){
     const b=sorted[j]
     if(b.x-b.rx>=a.x+a.rx)break
     if(Math.abs(b.y-a.y)>=a.ry+b.ry)continue
     const dx=b.x-a.x,dy=b.y-a.y,x=dx/(a.rx+b.rx)**2,y=dy/(a.ry+b.ry)**2
     const support=d=>Math.hypot(x*d.rx,y*d.ry)
     assert(dx*x+dy*y>=support(a)+support(b)-1e-12)
   }
 }
}

const blank={seed,density:0,tilt:0}
assert.deepEqual(beads(blank),[])
const still=beads({seed}),saved=structuredClone(still)
check(still)
const nominal=still.filter(d=>Math.abs(d.x)<19&&Math.abs(d.y)<10)
assert(nominal.length>=200&&nominal.length<=350)
assert(nominal.some(d=>d.ry>1.9&&d.vy<0))
assert(nominal.some(d=>d.ry<.1&&d.vy===0))
assert.equal(still,beads({seed,time:.001}))
assert.notDeepEqual(beads({seed:seed+1}),saved)

// Scrubbing and appending deposits must reproduce a single direct seek.
const journey={seed,dabs:[[1,-2,.45,.07],[2,2,1.9,.33],[7,-3,.74,.47]]}
const direct=beads({...journey,time:1.2})
check(direct)
assert.deepEqual(still,saved)
for(const time of [.02,.07,.14,.24,.33,.47,.775,1.2]){
 const dabs=journey.dabs.filter(d=>d[3]<=time)
 const frame=beads({...journey,time,dabs})
 if(time===1.2)assert.deepEqual(frame,direct)
}
const ink=[-12,6,1.9,1.2]
journey.dabs.push(ink)
const updated=beads({...journey,time:1.2})
assert.notDeepEqual(updated,direct)
beads(blank)
assert.deepEqual(beads({...journey,time:1.2}),updated)
ink[0]=-10
assert.notDeepEqual(beads({...journey,time:1.2}),updated)
journey.dabs.pop()
assert.deepEqual(beads({...journey,time:1.2}),direct)
assert.deepEqual(beads({seed}),saved)

// Two resting caps coalesce at the volume-weighted centre of mass.
// The radius of each deposit is defined against a reference water cap.
const first=[-.1,0,1,0],second=[.4,.1,.5,1],dabs=[first,second]
const ref=Math.PI*.65*(3+.65**2)/6
for(let fluid=0;fluid<4;fluid++){
 const dry=beads({...blank,dabs,fluid,wetting:0})[0]
 const wet=beads({...blank,dabs,fluid,wetting:1})[0]
 assert(wet.rx>dry.rx&&wet.h<dry.h)
 close(volume(dry),ref);close(volume(wet),ref)
 const merged=beads({...blank,dabs,fluid,time:1})
 assert.equal(merged.length,1)
 close(sum(merged),1.125*ref)
 close(merged[0].x,(8*first[0]+second[0])/9)
 close(merged[0].y,(8*first[1]+second[1])/9)
 assert.deepEqual(beads({...blank,dabs,fluid,time:4}),merged)
}

// The same large drop moves much farther in water than in glycerol.
// Detached satellites must be debited before the parent moves on.
const single={...blank,dabs:[[0,0,2,0]],time:.5}
const run=[0,1,2,3].map(fluid=>beads({...single,tilt:90,fluid}))
for(const caps of run){
 check(caps);close(sum(caps),8*ref)
}
const [water,glycerol,oil,wine]=run.map(biggest)
assert(water.y<oil.y&&oil.y<glycerol.y&&glycerol.y<0&&wine.y<0)
assert(run[0].length>2)
close(biggest(beads(single)).y,0)
const pinned=beads({...single,tilt:90,dabs:[[0,0,.25,0]],time:20})
assert.equal(pinned.length,1)
close(pinned[0].y,0)
assert.equal(pinned[0].vy,0)
const collision=beads({...single,tilt:90,dabs:[[0,0,2,0],[0,-4,.75,0]],time:.22})
close(sum(collision),(8+.75**3)*ref)
assert(volume(biggest(collision))>8*ref)

for(const fluid of [0,1,2,3]){
 const s={seed:99834,fluid,density:2,wetting:fluid%2}
 check(beads(s));check(beads({...s,time:.6}))
}
const long=beads({seed,tilt:0,wetting:0,density:2,time:20})
check(long)
assert(long.length<=6400-32)
// Residual film is a per-pose chart. Seek in both directions, including
// an exposure whose cap snapshot was acquired long before the chart.
const wet=tracks(still)
assert(wet instanceof Float32Array&&wet.length===256*208)
assert(wet.every(x=>x>=0&&x<=1))
assert.equal(tracks(still),wet)
const peak=(grid,row,lo,hi)=>Math.max(...grid.subarray(256*row+lo,256*row+hi))
assert(peak(wet,114,110,120)>.3) // Initial trail, above the main bead.
assert(!tracks(pinned).some(Boolean))
const savedField=tracks(direct).slice()
for(const time of [.125,.5,.6,1.2]){
 const field=tracks(beads({...journey,time}))
 assert(field.every(x=>x>=0&&x<=1))
 if(time===1.2)assert.deepEqual(field,savedField)
}
assert.deepEqual(tracks(direct),savedField)
const slide=t=>tracks(beads({...single,tilt:90,time:t}))
const path=slide(.5),oldPath=path.slice()
assert(peak(path,90,121,136)>.25) // Near (0, -5 mm), downstream only.
assert.equal(peak(path,117,121,136),0)
assert.deepEqual(tracks(run[0]),path)
const fresh=peak(slide(2),90,121,136),drained=peak(slide(4.25),90,121,136)
assert(Math.abs(drained/fresh-Math.exp(-1))<1e-6)
assert.deepEqual(path,oldPath)
assert.deepEqual(slide(.5),oldPath)
console.log('Meniscus passed seeded replay, timeline edits, volume, gravity, pinning, viscosity, coalescence, draining wet trails, disjoint caps and capacity.')
