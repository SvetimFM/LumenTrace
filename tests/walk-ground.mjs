import assert from 'node:assert/strict'
import {barriers,move,walker} from '../dist/walk.js'
import {ceiling,clearance,flightHeight,flightPose} from '../dist/earth-flight.js'
import {heightAt} from '../dist/ground.js'

// An affine hillside with both valleys and ridges. Every diagonal of
// either triangle in a grid cell must give exactly the same clearance.
const n=41,step=16,y=new Float32Array(n*n)
const slope=(x,z)=>x*.25-z*.0625
for(let j=0;j<n;j++)for(let i=0;i<n;i++)y[j*n+i]=slope((i-20)*step,(j-20)*step)
const ground={n,step,y},city={ground},grid=new Map()
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' differs from '+b)
const pose=(x,z)=>({ground,target:[x,slope(x,z)+1.62,z],pitch:.03,yaw:.6,lens:35,focus:12,optic:0})
for(const [x,z] of [[64,24],[-128,20],[0,0]]){
 const s=pose(x,z)
 near(clearance(s),1.62)
 const a={...s,target:s.target.slice()}
 flightPose(s,ceiling,a.yaw,20,a)
 near(s.target[1],350)
 near(s.pitch,Math.PI/2)
 near(s.lens,20)
 near(s.focus,350)
 const base=heightAt(ground,x,z)
 for(let i=1;i<=100;i++){
   const h=ceiling+(base+2-ceiling)*i/100
   const pitch=s.pitch
   assert(!flightHeight(s,h))
   assert(s.pitch<pitch)
   near(s.target[1],h)
   assert(s.focus>0)
 }
 assert(flightHeight(s,base-1))
 near(clearance(s),1.62)
 assert(!s.landing)
 for(const key of ['focus','lens','pitch','yaw'])near(s[key],a[key])
}
// A long pointer drag in one event and many tiny steps must agree.
for(const start of [1.62,7,60,154,205,350]){
 const one=[0,start,0],many=one.slice()
 move(grid,one,144,48,city)
 for(let i=0;i<720;i++)move(grid,many,144/720,48/720,city)
 near(one[1],many[1])
 if(start<=8)near(one[1]-slope(one[0],one[2]),start)
 if(start>=200)near(one[1],start)
 move(grid,one,-144,-48,city)
 near(one[1],start)
}

// A tree on the slope blocks the camera at its local height, including
// on the far side of y=0. The same drag in flight clears the crown.
for(const x of [24,-24]){
 const tree=new Float32Array([1,4,0,0,x,slope(x,0)+2,0,9,.22,2,.22,1,0,0,126,0,0,0,0,1])
 const walls=barriers(tree,ground),p=pose(x-32,0)
 move(walls,p.target,48,0,city)
 near(p.target[0],x-.56,1e-5)
 near(clearance(p),1.62)
 p.target[1]+=12
 move(walls,p.target,5,0,city)
 assert(p.target[0]>x+4)
}

// Exercise the same controls as the browser, including press-to-rise
// and a descent after the user has moved away from the original pin.
const pad={firstElementChild:{style:{}}}
const controls={stick:pad,ascend:{setPointerCapture(){}},descend:{setPointerCapture(){}}}
globalThis.document={getElementById:id=>controls[id]||{},addEventListener(){}}
globalThis.addEventListener=()=>{}
let tick
globalThis.requestAnimationFrame=fn=>{tick=fn;return 1}
globalThis.cancelAnimationFrame=()=>{tick=null}
let starts=0,landings=0
const s=Object.assign(pose(-90,0),{type:6})
const walk=walker({current:()=>s,enabled:()=>true,room:{geometry:new Float32Array(),city},
 start(){},finish(){},frame(){},
 takeoff:s=>{starts++;flightPose(s,s.target[1],s.yaw,20,{...s})},
 landed:()=>{landings++}})
walk.altitude(-80)
near(clearance(s),.3)
walk.altitude(s.target[1]+1.32)
walk.glide(180,15)
near(clearance(s),1.62)
walk.altitude(s.target[1]+1)
assert.equal(starts,0)
walk.altitude(s.target[1]+10)
assert.equal(starts,1)
// The same rocker and drag stay attached to the camera all the way up.
const landing=s.landing
for(const y of [349,350,351,35000,13500000,35000,351]){
 assert.equal(walk.altitude(y),false)
 near(s.target[1],y)
 assert.equal(s.landing,landing)
}
walk.glide(-180,-15)
near(s.target[1],351)
assert.equal(starts,1)
walk.altitude(-99)
near(clearance(s),1.62)
assert.equal(landings,1)
// A single upward step from the valley floor can both start a flight
// and stay below datum. Descending must bring us back to eye level.
walk.altitude(s.target[1]+9)
assert(s.target[1]<0)
near(clearance(s),10.62)
assert(s.landing?.flight)
walk.altitude(s.target[1]-12)
assert.equal(starts,2)
assert.equal(landings,2)
near(clearance(s),1.62)
// Keep the touch rockers pressed. The climb speed must build up in a
// valley and the down rocker must stop automatically after landing.
const touch={pointerId:1}
let t=performance.now()
controls.ascend.onpointerdown(touch)
for(let i=0;i<110&&clearance(s)<10;i++)tick(t+=20)
controls.ascend.onpointerup(touch)
assert(s.target[1]<0&&clearance(s)>=10&&s.landing?.flight)
controls.descend.onpointerdown(touch)
for(let i=0;i<110&&tick;i++)tick(t+=20)
assert(!tick&&!s.landing)
assert.equal(landings,3)
near(clearance(s),1.62)
console.log('Signed terrain, contour walking, hillside collisions, drag equivalence, flight and unbroken orbital travel passed.')
