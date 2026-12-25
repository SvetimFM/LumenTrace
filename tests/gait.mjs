// How people walk, from the state that the solver writes to the soles that are drawn:
// sixty pictures a second of whole walks, level, uphill, over a kerb and up the steps.
// A foot on the ground stays where it is, and what steps, knees, hips and speeds are is
// held against people who were measured.
import assert from 'node:assert/strict'
import {startWalk,walkOn,walkAt,newWalk,walking,stepOf,legOf,measured} from '../dist/gait.js'
import {personOf,skeletonOf,newPose,pose,frames,bones} from '../dist/people.js'
import {paceOf} from '../dist/circulation.js'
import {resolveTraffic} from '../dist/traffic.js'
import {rng} from '../dist/world.js'
const {hypot,sin,cos,PI,max,min,abs,sqrt,atan2,floor}=Math,HZ=8,G=9.81
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length,near=(a,b,by,said)=>assert(abs(a-b)<=by,`${said}: ${(+a).toFixed(3)}, not ${b}`)
const B=Object.fromEntries(bones.map((b,i)=>[b,8*i]))
// Where somebody is after t seconds who walks at v.
const ways={
 straight:(t,v)=>[0,v*t],
 bend:(t,v)=>[3-3*cos(v*t/3),3*sin(v*t/3)],
 // Brakes with 1.6 m/s2, stands for a while, and starts again.
 // Turns a pram round: goes back a bit, while the pram comes round as fast as it can.
 back:(t,v)=>{const b=v/1.6,u=t-4-b;return [0,(t<4?v*t:t<4+b?v*t-.8*(t-4)**2:v*(4+b)-.8*b*b)-(u<0?0:u<b?.8*u*u:v*(u-b/2))]},
 stop:(t,v)=>{const b=v/1.6,u=t-8;return [0,(t<4?v*t:t<4+b?v*t-.8*(t-4)**2:v*(4+b)-.8*b*b)+(u<0?0:u<b?.8*u*u:v*(u-b/2))]},
}
const lands={
 level:()=>0,
 slope:(x,z)=>.06*z+.03*x,
 kerb:(x,z)=>z>5&&z<9?.13:0,
 steps:(x,z)=>.16*max(0,min(12,floor((z-4)/.32)))-.16*max(0,min(12,floor((z-12)/.32))),
}
const s0=new Map(),crowd=[],led={back:t=>max(0,min(PI,.55*(t-3.5)))}
// One walk. visit(t, walk, posture, feet) sees every picture: both feet with the heel
// and the tip of the sole in the world, from the frame that the drawing of the shoe has.
function walk({way='straight',land='level',seed=.381,role='',v=1.34,seconds=14},visit){
 const path=ways[way],ground=lands[land],states=[],kit=s0.get(seed+role)??s0.set(seed+role,personOf(seed,'mild',role)).get(seed+role),{s}=kit
 for(let i=0;i<=seconds*HZ;i++){
   const d=new Float32Array(18),[x,z]=path(i/HZ,v),[X,Z]=path((i+1)/HZ,v),old=states[i-1]
   d[1]=x;d[2]=z;d[4]=v
   if(old)walkOn(d,0,old,seed,old[15],1/HZ,led[way]?.(i/HZ),role);else startWalk(d,0,seed,x,z,atan2(X-x,Z-z),v,role)
   states.push(d)
 }
 const p=newPose(),w=newWalk()
 for(let f=0;f<(seconds-1)*60;f++){
   const t=f/60,k=floor(t*HZ+1e-9),g=t*HZ-k,a=states[k],b=states[k+1]
   walkAt(w,a,b,0,g)
   const x=a[1]+g*(b[1]-a[1]),z=a[2]+g*(b[2]-a[2])
   walking(p,s,w,x,z,ground,t,seed);pose(s,p)
   const c=cos(w.heading),d=sin(w.heading),F=frames
   const feet=['footL','footR'].map(n=>{const o=B[n];return [-s.heel,s.toe].map(v=>{
     const [C,D,E,H]=F.subarray(o+3,o+7),y=-s.ankle,u=F[o]+v*D*H+y*D*E,q=F[o+2]+v*C*H+y*C*E,X=x+u*c+q*d,Z=z-u*d+q*c
     return {x:X,y:F[o+1]+y*H-v*E,z:Z,over:F[o+1]+y*H-v*E-ground(X,Z)}
   })})
   visit(t,w,p,feet,s,states[k])
 }
 return s
}

// 1. Feet. An end of the sole that touches the ground stays there until it leaves it, is
//    never deeper than a centimetre, and in a walk one foot is always down.
//    Nor does anybody sink to the knees who sets off, stops or turns back.
const worst={slide:0,deep:0,high:0,low:1};let films=0,contacts=0
for(const [land,way,paces] of [['level','straight',[.45,.9,1.34,1.9,2.4]],['level','bend',[.7,1.34,1.9]],['level','stop',[.7,1.34,1.9]],['level','back',[.45,.7,1.1]],['slope','straight',[.7,1.34,1.9]],['kerb','straight',[.7,1.34]],['steps','straight',[.6,.9]]])
 for(const v of paces)for(const [seed,role] of [[.137,''],[.381,''],[.905,''],[.642,'child'],[.211,'old']]){
   const way0=[[0,0],[0,0]].map(l=>l.map(()=>null)),said=`${role||'somebody'} at ${v} m/s, ${way}, ${land}`
   walk({way,land,seed,role,v},(t,w,p,feet,s)=>{
     if(land==='level'&&v<2.1){const h=p.hips[1]/(s.thigh+s.shin+s.ankle);worst.low=min(worst.low,h);assert(h>(way==='back'?.77:.85),`${said}: the hips are at ${(100*h).toFixed(0)} % of the length of the legs after ${t.toFixed(2)} s`)}
     let low=9
     // On the edge of a kerb it is the middle of a sole that stands.
     for(const [a,b] of feet)for(let i=0;i<=10;i++){const f=i/10,at=n=>a[n]+f*(b[n]-a[n]);low=min(low,at('y')-lands[land](at('x'),at('z')))}
     for(const [k,foot] of feet.entries())for(const [e,q] of foot.entries()){
       worst.deep=max(worst.deep,-q.over);assert(q.over>-.01,`${said}: a foot is ${(-100*q.over).toFixed(1)} cm deep in the ground after ${t.toFixed(2)} s`)
       if(q.over>.002){way0[k][e]=null;continue}
       const from=way0[k][e]??=(contacts++,q),slide=hypot(q.x-from.x,q.z-from.z)
       worst.slide=max(worst.slide,slide);assert(slide<.01,`${said}: a foot slides ${(100*slide).toFixed(1)} cm on the ground after ${t.toFixed(2)} s`)
     }
     if(v<2.1){worst.high=max(worst.high,low);assert(low<.02,`${said}: both feet are ${(100*low).toFixed(1)} cm above the ground after ${t.toFixed(2)} s`)}
   });films++
 }

// 2. Steps. 21 adults at five speeds, Murakami and Otaka 2017 (J Phys Ther Sci 29:722,
//    table 1). Here somebody with legs as long as the average of ANSUR II walks as fast.
const average=[...Array(400).keys()].map(i=>(i*.6180339887+.31)%1).map(seed=>({seed,leg:legOf(personOf(seed,'mild').s)})).sort((a,b)=>abs(a.leg-.87)-abs(b.leg-.87))[0].seed
for(const [v,step] of [[.19,.43],[.35,.47],[.82,.58],[1.32,.70],[1.97,.87]]){
 let last=null;const long=[]
 walk({v,seed:average,seconds:16},(t,w)=>{const n=floor(w.phase+1e-9),z=w.prints[n&1][1];if(last&&n>last[0]&&t>2)long.push(z-last[1]);if(!last||n>last[0])last=[n,z]})
 near(mean(long)/step,1,.1,`a step at ${v} m/s is ${mean(long).toFixed(2)} m`)
}

// 3. Joints. Thigh and knee follow from hip and foot. At a pace of .44 they are within a
//    few degrees of 24 people who were measured (Fukuchi et al. 2018, PeerJ 6:e4640), whose
//    thighs were measured against a pelvis that leans ahead, here against the plumb line.
//    The pelvis goes up and down by some centimetres.
{
 const rows=Array.from({length:20},()=>[[],[],[],[]]),high=[],F=frames
 const s=walk({seed:average,v:.44*sqrt(G*.87),seconds:16},(t,w,p,feet)=>{
   if(t<2)return
   high.push(p.hips[1])
   for(const [k,l] of ['L','R'].entries()){
     const lean=o=>-atan2(F[o+5]*(F[o+3]>0?1:-1),F[o+6]),a=lean(B['thigh'+l]),b=lean(B['shin'+l]),q=((w.phase+k)%2)/2,x=w.pace/sqrt(G*.87)
     rows[min(19,floor(20*q))].forEach((l,i)=>l.push([a,a-b,measured('hip',q,x),measured('knee',q,x)][i]*180/PI))
   }
 })
 const line=i=>rows.map(r=>mean(r[i])),off=(a,b,tilt=0)=>sqrt(mean(a.map((v,i)=>(v-b[i]-tilt)**2))),[thigh,knee,hip,bent]=[0,1,2,3].map(line),tilt=mean(thigh)-mean(hip)
 assert(tilt<-3&&tilt>-16,'a pelvis leans by '+tilt.toFixed(1))
 assert(off(thigh,hip,tilt)<5,'thighs are '+off(thigh,hip,tilt).toFixed(1)+' degrees off');assert(off(knee,bent)<8,'knees are '+off(knee,bent).toFixed(1)+' degrees off')
 // A knee gives way a little when the foot takes the weight.
 near(mean(knee.slice(2,4)),mean(bent.slice(2,4)),5,'a knee under load')
 const bob=max(...high)-min(...high);assert(bob>.015&&bob<.06,`the pelvis moves ${(100*bob).toFixed(1)} cm`)
 assert(max(...high)<s.thigh+s.shin+s.ankle)
}

// 4. Whoever stands keeps the feet where they are.
{
 const at=[]
 walk({v:0,seconds:22},(t,w,p,feet)=>at.push(feet.flat().flatMap(q=>[q.x,q.y,q.z])))
 assert(at.every(q=>q.every((v,i)=>abs(v-at[0][i])<1e-3)),'somebody who stands moves the feet')
}

// 5. Speeds. Weidmann 1993: 1.34 m/s with a deviation of .26, and the less room the slower.
{
 const r=rng(77),v=Array.from({length:6000},()=>paceOf(r)),m=mean(v)
 near(m,1.34,.02,'mean speed');near(sqrt(mean(v.map(x=>(x-m)**2))),.26,.02,'its deviation')
 // A column of people who all go the same way over an open square: how many are within two
 // metres of somebody, and how fast they are there. Nobody slows down because others are
 // behind them, and the more there are the slower, as Weidmann has it.
 const weidmann=d=>1.34*(1-Math.exp(-1.913*(1/d-1/5.4)))
 for(const [dense,by] of [[.2,.02],[.5,.1],[1,.12],[1.5,.12],[2,.15],[3,.15]]){
   const gap=1/sqrt(dense),n=9,s={key:'',seed:3,time:0,target:[0,1.6,0],walker:null,objects:[],people:1,traffic:0,rain:0},city={static:new Float32Array(4)},late=new Array(n*n).fill(0),off=[]
   for(let t=0;t<=5*HZ;t++){
     s.time=t/HZ
     const list=resolveTraffic(s,city,late.map((l,i)=>({id:i,x:(i%n-4)*gap+.1*sin(i*7),z:(floor(i/n)-4)*gap+.1*cos(i*5)+1.34*(s.time-l),angle:0,speed:1.34,seed:.01+i*.0113,route:{late:l}})))
     // Being held up makes everything later that they are going to do (circulation.js).
     for(const a of list)late[a.id]=a.late
     if(dense<.3)assert(list.every(a=>a.speed>1.3),'somebody slows down whose way is free, '+t/HZ+' s')
     if(t<=HZ)continue
     const mid=list.filter(a=>a.id%n>1&&a.id%n<n-2&&a.id>=2*n&&a.id<n*n-2*n),d=mean(mid.map(a=>list.filter(b=>hypot(b.x-a.x,b.z-a.z)<2).length/(PI*4)))
     off.push(mean(mid.map(a=>a.speed))-weidmann(d))
   }
   near(mean(off),0,by,`speed against Weidmann's with ${dense} people on a square metre`);crowd.push(mean(off).toFixed(2))
 }
 // Somebody quick comes up behind somebody slow. They go around, and do not tread on the
 // heels of the other one, who has no eyes in the back and walks on.
 for(const aside of [0,.05,.2,-.15]){
   const s={key:'',seed:3,time:0,target:[0,1.6,0],walker:null,objects:[],people:1,traffic:0,rain:0},city={static:new Float32Array(4)},late=[0,0]
   let past=0
   for(let t=0;t<=10*HZ;t++){
     s.time=t/HZ
     const list=resolveTraffic(s,city,[[0,1,0],[aside,1.6,-4]].map(([x,v,z],id)=>({id,x,z:z+v*(s.time-late[id]),angle:0,speed:v,seed:.31+.36*id,route:{late:late[id]}})))
     for(const a of list)late[a.id]=a.late
     const [slow,quick]=[0,1].map(i=>list.find(a=>a.id===i)),behind=slow.z-quick.z
     if(behind<0)past||=s.time
     assert(abs(slow.x)<.15&&abs(slow.speed-1)<.21,`who is overtaken goes aside by ${slow.x.toFixed(2)} m, at ${slow.speed.toFixed(2)} m/s`)
     assert(behind<0||behind>.7||abs(quick.x-slow.x)>.15,`somebody walks ${behind.toFixed(2)} m behind somebody else`)
   }
   assert(past&&past<8.5,'who is quicker gets past after '+past+' s')
 }
}
console.log(`gait: ${films} walks, ${contacts} times a sole comes down, slides ${(1000*worst.slide).toFixed(1)} mm at most, ${(1000*worst.deep).toFixed(1)} mm deep, ${(1000*worst.high).toFixed(1)} mm high, hips at ${(100*worst.low).toFixed(0)} % of the legs at least; in a crowd ${crowd.join(', ')} m/s from Weidmann`)
