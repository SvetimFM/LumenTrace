// How a camera moves, and what it may not run into. Every way has weight, a point of the
// world stays where the frame wants it, a hand stays a hand, and rays and distances agree
// with a slow witness that asks point after point.
import assert from 'node:assert/strict'
import {smooth,cruise,aimAt,project,fit,along,hand} from '../dist/moves.js'
import {blockers} from '../dist/blockers.js'
import {tree} from '../dist/streets.js'
import {rng} from '../dist/world.js'
const {abs,hypot,max,cos,sin}=Math,r=rng(7)

// 1. From rest to rest, at the stated jerk, and a point stays where it is put.
for(const [a,b] of [[.3,.3],[0,.4],[.25,0]]){
 assert(abs(cruise(0,a,b))<1e-12&&abs(cruise(1,a,b)-1)<1e-12)
 let last=0
 for(let i=1;i<=400;i++){const v=cruise(i/400,a,b);assert(v>=last&&v-last<.0045,'a jump on the way');last=v}
}
let jerk=0
for(let i=3;i<=1000;i++)jerk=max(jerk,abs(smooth(i/1000)-3*smooth((i-1)/1000)+3*smooth((i-2)/1000)-smooth((i-3)/1000))*1e9)
assert(jerk<60.5&&jerk>58,`the least jerk from rest to rest is 60 d/T³, not ${jerk}`)
for(let i=0;i<400;i++){
 const eye=[9*r(),3*r(),9*r()],p=[eye[0]+8*(r()-.5),eye[1]+3*(r()-.5),eye[2]+6+9*r()],f=[.2+.6*r(),.2+.6*r()],lens=24+80*r(),ar=[16/9,1,.5625,2.39][i&3]
 const q=project(eye,aimAt(eye,p,f,lens,ar),p,lens,ar)
 assert(q.depth>0&&abs(q.x-f[0])<1e-9&&abs(q.y-f[1])<1e-9,'the point left its place')
}
const line=Array.from({length:30},(_,i)=>2+.3*i-.004*i*i),poly=fit(line)
for(let i=0;i<30;i++)assert(abs(along(poly,i/29)-line[i])<1e-6)
for(let t=0;t<60;t+=.01){const h=hand(t,3);assert(hypot(...h.at)<.03&&abs(h.yaw)<.007&&abs(h.pitch)<.006)}

// 2. Rays and distances against solids, beside a slow witness that asks points.
{
 const solids=Array.from({length:60},(_,i)=>{const a=6*r();return [40*r()-20,4*r(),40*r()-20,i%3?7:1,.3+2*r(),.3+2*r(),.3+2*r(),cos(a),sin(a),0,0,0,0,0,0,1]})
 const see=blockers(tree(solids)),into=([x,y,z],q,g=0)=>{x-=q[0];y-=q[1];z-=q[2];return abs(x*q[7]-z*q[8])<q[4]+g&&abs(y)<q[5]+g&&abs(x*q[8]+z*q[7])<q[6]+g}
 let met=0,free=0
 for(let i=0;i<300;i++){
   const a=[44*r()-22,5*r(),44*r()-22],b=[44*r()-22,5*r(),44*r()-22],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),d=see.first(a,b)
   const at=t=>a.map((v,j)=>v+(b[j]-v)*t/l),inside=(t,g)=>solids.some(q=>into(at(t),q,g))
   let want=Infinity
   for(let t=0;t<l&&want===Infinity;t+=.02)if(inside(t,0))want=t
   if(want<Infinity){met++;assert(d<=want+1e-6&&(d>want-.05||inside(d,.001)),`met at ${d}, not ${want}`)}
   else {free++;assert(d===Infinity||inside(d,.03),'something where there is nothing')}
   const near=see.room(a,3)
   for(let k=0;k<20&&near>0;k++){const v=[r()-.5,r()-.5,r()-.5],n=hypot(...v);assert(!solids.some(q=>into(a.map((x,j)=>x+v[j]/n*near*.999),q)),'nearer than said')}
 }
 assert(met>60&&free>30)
}
console.log('A camera moves with weight and knows what is in its way.')
