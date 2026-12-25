// The craft around a visitor: as large as the real one, in one piece at any angle, and
// never in front of the eyes.
import assert from 'node:assert/strict'
import {bodyOf,frame,placed} from '../dist/craft-body.js'
import {craft} from '../dist/aircraft.js'
import {extents} from '../dist/solids.js'
const {abs,max,min,hypot,sin,cos,PI}=Math
// The corners of a solid from its words alone, as the kernels read them.
function corners(q){
 const [w,h,l]=extents(q),C=q[7],S=q[8],a=q[14],b=q[15],x=[C,0,-S],y=[a*S,b,a*C],z=[b*S,-a,b*C],out=[]
 for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])out.push([0,1,2].map(n=>q[n]+i*w*x[n]+j*h*y[n]+k*l*z[n]))
 return out
}
const still={at:[0,0,0],yaw:0}
// Span and length as published (aircraft.js names the sources).
for(const [name,span] of [['plane',11],['glider',17],['gull',1.35]]){
 const across=bodyOf({craft:name,...still}).flatMap(corners).map(p=>p[0]),wide=max(...across)-min(...across)
 assert(abs(wide/span-1)<.12,`the ${name} is ${wide.toFixed(2)} m wide and not ${span}`)
}
{const up=bodyOf({craft:'balloon',...still}).flatMap(corners).map(p=>p[1]),h=max(...up);assert(abs(h/craft.balloon.size.height-1)<.12,'the balloon is '+h+' m high')}
// At any angle every end of every solid is where the frame puts it: nothing comes apart.
// What is thin is allowed to twist about its length.
let ends=0,off=0
for(const name of Object.keys(craft))for(const [yaw,pitch,roll] of [[1,0,0],[2.5,.3,.6],[-2,-.2,-1],[.4,.1,1.2]]){
 const f=frame(5,60,-7,yaw,pitch,roll),flat=bodyOf({craft:name,...still}),there=bodyOf({craft:name,at:[5,60,-7],yaw,pitch,roll})
 assert.equal(flat.length,there.length)
 flat.forEach((q,i)=>{
   const p=there[i]
   assert(abs(hypot(p[7],p[8])-1)<1e-6&&abs(hypot(p[14],p[15])-1)<1e-6,name+': a solid is not turned but torn')
   if(q[3]!==7&&q[3]!==22&&q[3]!==24)return
   // The middle of both ends of the longest side.
   const tips=a=>{const [w,h,l]=extents(a),C=a[7],S=a[8],m=a[14],n=a[15],[k,d]=[[w,[C,0,-S]],[h,[m*S,n,m*C]],[l,[n*S,-m,n*C]]].sort((x,y)=>y[0]-x[0])[0];return [1,-1].map(j=>[0,1,2].map(i=>a[i]+j*k*d[i]))}
   const want=tips(q).map(([x,y,z])=>[0,1,2].map(i=>f.o[i]+f.r[i]*x+f.u[i]*y+f.v[i]*z)),is=tips(p),far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
   const [w,h,l]=extents(q).sort((a,b)=>b-a)
   if(w<1.3*h)return
   const miss=min(max(far(want[0],is[0]),far(want[1],is[1])),max(far(want[0],is[1]),far(want[1],is[0])))
   ends++;off=max(off,miss)
 })
}
assert(ends>300&&off<1e-4,`an end is ${off} m from its place`)
// The eyes are free: not in a solid, and nothing within a hand before them.
const inside=(q,[x,y,z],more)=>{const [w,h,l]=extents(q),C=q[7],S=q[8],a=q[14],b=q[15],X=x-q[0],Y=y-q[1],Z=z-q[2];return abs(X*C-Z*S)<w+more&&abs(X*a*S+Y*b+Z*a*C)<h+more&&abs(X*b*S-Y*a+Z*b*C)<l+more}
for(const name of Object.keys(craft))for(const flap of [0,1.5,3,4.7]){
 const [u,y,v]=craft[name].eye,eye=name==='gull'?[0,.42,-1.05]:[u,y,v]
 for(const q of bodyOf({craft:name,...still,flap,beat:1,burning:true}))if(q[5]<8)assert(!inside(q,eye,.06),`${name}: the eyes are in a solid at ${q.slice(0,7).map(n=>n.toFixed(2))}`)
}
// Wings beat: both go up together, and down together.
const tip=(flap,side)=>bodyOf({craft:'gull',...still,flap,beat:1}).flatMap(corners).filter(p=>p[0]*side>.4).map(p=>p[1]).reduce((a,b)=>max(a,b))
assert(tip(PI/2,1)-tip(-PI/2,1)>.3&&abs(tip(PI/2,1)-tip(PI/2,-1))<.02,'the wings do not beat together')
console.log(`craft-body: four sizes as published, ${ends} ends in place at any angle, the eyes are free`)
