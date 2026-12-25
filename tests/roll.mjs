// A solid that tumbles: turned, tilted and rolled in the two words that used to hold the
// tilt alone. Both builds of the kernel against the same body turned by a matrix.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,rng} from '../dist/world.js'
import {pointRay} from '../dist/stage.js'
import {tree} from '../dist/streets.js'
import {frameOf,setFrame,frameFrom,anglesOf,moveSolid,reachOf,rolled,extents} from '../dist/solids.js'
import {support} from '../dist/solid-outline.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'

const random=rng(4711),between=(a,b)=>a+(b-a)*random(),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Any frame, by a unit quaternion.
function anyFrame(){
 let q;do q=[0,0,0,0].map(()=>between(-1,1));while(Math.hypot(...q)>1||Math.hypot(...q)<.1)
 const l=Math.hypot(...q),[w,x,y,z]=q.map(v=>v/l)
 return [1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]
}
const near=(a,b,e,what)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<e,what+': '+[...a]+' is not '+[...b]))
let most=0
for(let i=0;i<4000;i++){
 // Every fifth stands on an edge of the numbers: straight up, on its head, a quarter turn.
 const m=i%5?anyFrame():[...frameFrom(...[0,1,2].map(()=>Math.PI/2*Math.floor(between(-2,3))))]
 const q=new Float32Array(solid(0,0,0,7,1,1,1,{id:1}));setFrame(q,0,m)
 assert(q.every(Number.isFinite));near(frameOf(q),m,2e-6,'there and back in 32 bits')
 if(rolled(q))most++
 near(frameFrom(...anglesOf(m)),m,1e-6,'through three angles')
}
assert(most>2500)
// Without a roll the words stay what they always were.
for(const [yaw,tilt] of [[.4,0],[2,-.7],[-3,1.4]]){
 const q=solid(0,0,0,7,1,1,1,{yaw,tilt,id:1}),p=setFrame([...q],0,frameOf(q))
 near(p,q,1e-9,'a plain solid')
}
// Seen by the kernels. The reference is a box, an ellipsoid and a pipe in their own frame.
const cams=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))),atlas=read('dist/type.bin')
const inside={
 7:(v,[w,h,l])=>Math.max(Math.abs(v[0])/w,Math.abs(v[1])/h,Math.abs(v[2])/l)-1,
 9:(v,[w,h,l])=>Math.hypot(v[0]/w,v[1]/h,v[2]/l)-1,
 22:(v,[w,h,l])=>Math.max(Math.hypot(v[0]/w,v[2]/l),Math.abs(v[1])/h)-1
}
let met=0
for(let i=0;i<18;i++){
 const type=[7,9,22][i%3],size=[between(.3,1),between(.3,1),between(.3,1)],m=anyFrame()
 const q=setFrame(solid(0,30,0,type,...size,{id:27,code:0}),0,m),from=[between(-6,6),30+between(-4,4),-9]
 const to=[0,30,0].map((v,k)=>v-from[k]),l=Math.hypot(...to)
 const s=yard({target:from,yaw:Math.atan2(to[0],to[2]),pitch:-Math.asin(to[1]/l),lens:100,distance:0}),f=yardFrame(s,[q])
 for(const cam of cams){cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)}
 // The box of the tree holds all of it, and touches it.
 const reach=reachOf(q)
 for(let k=0;k<3;k++){const n=[0,0,0];n[k]=1;const far=support(q,n);assert(far<=reach[k]+1e-9);if(type===7)assert(Math.abs(far-reach[k])<1e-9)}
 const [box]=[tree([q])];assert(box[4]<=-reach[0]+1e-5&&box[8]>=reach[0]-1e-5)
 for(let j=0;j<40;j++){
   const x=between(60,240),y=between(60,240),hits=cams.map(c=>[...c.pick(x,y,300,300,true)])
   assert.deepEqual(hits[0],hits[1],'both builds agree')
   const d=pointRay(s,300,300,x,y),n=Math.hypot(...d),gap=t=>{const p=from.map((v,k)=>v+t*d[k]/n-q[k]);return inside[type]([0,3,6].map(k=>dot(p,m.slice(k,k+3))),size)}
   let want=null
   for(let t=l-2;t<l+2;t+=.004)if(gap(t)<0){let a=t-.004,b=t;for(let e=0;e<30;e++){const c=(a+b)/2;if(gap(c)<0)b=c;else a=c}want=b;break}
   const hit=hits[0],got=hit[5]===type?Math.hypot(...[2,3,4].map((k,e)=>hit[k]-from[e])):null
   if(want===null||got===null){assert(want===got||Math.min(...Array.from({length:400},(_,e)=>gap(l-2+e*.01)))>-.03,'a miss is only at the rim');continue}
   met++
   assert(Math.abs(want-got)<2e-3,`${type}: ${got} is not ${want}`)
 }
}
assert(met>150,'only '+met)
// A drawing that is moved keeps its shape.
{
 const a=solid(.2,.5,-.1,7,.1,.5,.1,{yaw:.3,tilt:.2,id:1}),b=solid(-.3,.9,.4,22,.05,.3,.05,{yaw:1,id:1,code:1}),list=[...a,...b],m=anyFrame()
 for(const i of [0,16])moveSolid(list,i,m,3,4,5)
 const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
 assert(Math.abs(d(list,list.slice(16))-d(a,b))<1e-9)
 const A=frameOf(a),B=frameOf(b),C=frameOf(list),D=frameOf(list,16)
 for(const i of [0,3,6])assert(Math.abs(dot(A.slice(i,i+3),B.slice(6))-dot(C.slice(i,i+3),D.slice(6)))<1e-9)
}
console.log('roll: '+met+' rays meet what tumbles where it is')
