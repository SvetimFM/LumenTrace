// A bicycle's chain: a closed loop that passes over the ring and the cog without
// sliding, by the way that the wheel has gone.
import assert from 'node:assert/strict'
import {vehicles,templateOf,setVehicle} from '../dist/vehicles.js'
import {loopOf,onLoop,driveOf,pitch} from '../dist/chain.js'
const {abs,hypot,PI,cos,sin,sqrt}=Math
const near=(a,b,e,text)=>assert(abs(a-b)<=e,`${text}: ${a}, not ${b}`)
// 1. The loop is as long as the formula for a belt around two wheels says, closed, without
//    a corner, and as far from each axle as the wheel there is large.
{
 const D=.45,R=.09,r=.037,loop=loopOf({at:[.28,-.08],r:R},{at:[.33,-.08-sqrt(D*D-.0025)],r}),L=2*sqrt(D*D-(R-r)**2)+PI*(R+r)+2*(R-r)*Math.asin((R-r)/D)
 near(loop.length,L,1e-9,'the length of the loop')
 let last=onLoop(loop,0,[])
 for(let i=1;i<=2000;i++){
   const q=onLoop(loop,i*L/2000,[]),step=hypot(q[0]-last[0],q[1]-last[1])
   near(step,L/2000,1e-6,'a step along the loop');near(hypot(q[2],q[3]),1,1e-9,'its direction')
   assert(q[2]*last[2]+q[3]*last[3]>.999,'a corner in the chain')
   assert(hypot(q[0]-.28,q[1]+.08)>R-1e-9&&hypot(q[0]-.33,q[1]-loop.b.at[1])>r-1e-9,'the chain runs through a wheel')
   last=q
 }
 near(onLoop(loop,-.2,[])[1],onLoop(loop,L-.2,[])[1],1e-9,'backwards')
 assert(onLoop(loop,.01,[])[3]>.9,'above the chain goes ahead')
}
// 2. In the drawings.
const buf=new Float32Array(16*3000)
const drawn=(t,way,level=4,more)=>{const n=setVehicle(buf,0,t,level,{x:0,z:0,c:1,d:0},{paint:1,paint2:1,way,steer:0,turn:0,beacon:0,...more});return Array.from({length:n},(_,i)=>[...buf.subarray(16*i,16*i+16)])}
let made=0
for(const r of vehicles.filter(q=>q?.ride?.chain)){
 made++
 const t=templateOf(r.id,'nl'),wheel=t.axles.findLast(a=>a.r<1&&a.steer===0&&!a.drive),{loop,per,side,plates}=driveOf(r.ride,wheel),{feet,gear}=r.ride
 near(loop.length/plates/pitch,3,.06,r.name+': three links for a plate')
 assert(loop.b.r>.025&&loop.b.r<.06,r.name+': a cog of '+loop.b.r)
 const links=q=>q[3]===7&&abs(q[0]-side)<1e-4&&abs(q[6]-.0135)<1e-5
 assert.equal(drawn(t,0,4).filter(links).length,plates);assert.equal(drawn(t,0,3).filter(links).length,0,'plates from afar')
 for(const way of [0,1.3,77.7]){
   const dw=.01,a=drawn(t,way),b=drawn(t,way+dw)
   for(const [i,q] of a.entries())if(links(q)){
     const p=b[i],chord=hypot(p[1]-q[1],p[2]-q[2])
     // As fast as the teeth of the ring and those of the cog.
     near(chord,dw/gear*2*PI*loop.a.r,3e-5,r.name+': along the ring');near(chord,dw/wheel.r*loop.b.r,3e-5,r.name+': along the cog')
     const [h,v]=[q[1]-feet[1],q[2]-feet[2]],far=hypot(h,v)
     if(abs(far-loop.a.r)<1e-5&&v>.02){
       // Around the ring it turns by the same angle as the pedals.
       const turn=Math.atan2(p[2]-feet[2],p[1]-feet[1])-Math.atan2(v,h)
       near(turn,dw/gear*2*PI,2e-4,r.name+': with the cranks')
       // It lies along the ring.
       near(q[14]*v+q[15]*h>0?1:0,1,0,r.name+': which way a plate lies');near(abs(-q[14]*h+q[15]*v)/far,0,1e-3,r.name+': a plate across the ring')
     }
   }
 }
 // One round of the cranks brings the pedals back, and leaning takes the chain along.
 const at=drawn(t,0).filter(q=>abs(q[4]-.045)<1e-5&&abs(q[5]-.01)<1e-5),round=drawn(t,gear).filter(q=>abs(q[4]-.045)<1e-5&&abs(q[5]-.01)<1e-5)
 assert.equal(at.length,2);for(const i of [0,1])near(at[i][1],round[i][1],1e-4,'a round of the pedals')
 const up=drawn(t,2),lean=drawn(t,2,4,{lean:.3})
 for(const [i,q] of up.entries())if(links(q)){near(lean[i][0],q[0]*cos(.3)+q[1]*sin(.3),1e-5,'leaning');near(lean[i][1],q[1]*cos(.3)-q[0]*sin(.3),1e-5,'leaning')}
}
assert.equal(made,2)
console.log('A bicycle: the chain runs with the cranks and the wheel, without a slip')
