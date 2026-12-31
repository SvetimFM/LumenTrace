// A flight record is a rest-space address. Lane centres, flower heads
// and the endpoints of a nectar visit use absolute district metres.
// Only the fitted size of a primitive can depend on the camera.
import {rng} from './world.js?v=a24778a34563'
import {flightExposure} from './weather.js?v=a24778a34563'
import {districtVector} from './spatial.js?v=a24778a34563'
const {PI,cos,sin,max,min,round,hypot,atan2}=Math,TAU=2*PI

export const flightTag=a=>['flight',a[0],a[1],a[2],a[11]]
const matches=(a,b)=>a&&a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]
function laneRecord(s,f){
 const {seed,marine,corridor,gulls,x,y,z,rx,rz,c=1,d=0}=f
 return [0,seed,0,+!!marine+2*(+!!corridor)+4*(+!!gulls),x+(s.ox||0),y,z+(s.oz||0),rx,rz,c,d,0]
}
function visitRecord(s,from,to,day){
 const [x,y,z,key]=from,[u,v,w]=to,ox=s.ox||0,oz=s.oz||0
 return [1,key,0,+day,x+ox,y,z+oz,u+ox,v,w+oz,0,0]
}
function flightSize(path,amount){
 const r=rng(path[1])
 r();r()
 return round((path[3]&2?3+3*r():3+5*r())*amount)
}
// Geometry and surface tracking call the same joint evaluator. Joint
// numbers have gaps for details such as feathers and legs that can be
// below the ray footprint. Adding those never renumbers another patch.
function evaluate(s,path,begin,part){
 const [kind,seed,i,flags,x,y,z,rx,rz,c,d]=path
 const ox=s.ox||0,oz=s.oz||0,t=s.time,wind=min(2.5,s.wind||0)
 const r=rng(seed)
 if(kind===0){
   const marine=flags&1,corridor=flags&2
   const omega=(corridor?4.5+1.6*r():6.9+2.8*r())/max(rx,rz)
   const a0=TAU*r()+t*omega
   r() // lane population
   for(let j=0;j<i;j++){r();r()}
   const side=i%2?1:-1,j=(i+1)>>1,k=r(),span=(marine?.61:corridor?.318:.414)*(.93+.14*r())
   const a=a0-(corridor?i*.475:j*.116)+.015*sin(t*.84+k*7)
   const R=rx+(corridor?0:side*j*1.58),Q=rz+(corridor?0:side*j*1.58)
   const u=R*sin(a),v=Q*cos(a)
   const X=x-ox+c*u+d*v,Z=z-oz+c*v-d*u
   const Y=y+1.6*sin(.64*t+k*.32)+side*j*.32+.17*wind*sin(a*2)
   const rate=omega+.0126*cos(t*.84+k*7),du=R*rate*cos(a),dv=-Q*rate*sin(a)
   const vx=c*du+d*dv,vz=c*dv-d*du
   const theta=atan2(vx,vz),bend=atan2(R*Q*rate*rate,9.81*hypot(R*cos(a),Q*sin(a)))
   if(!begin(X,Y,Z,theta+PI/2,vx,vz,2*span))return
   const beat=(corridor?6.4:marine?3.47:5.37)*TAU*t+k*12
   const glide=max(0,min(1,1.47*sin(t*1.41+k*3)+.39+.21*wind))
   const color=marine?.93:.09
   part(1,0,Y,0,.33*span,.111*span,.112*span,color,.01)
   part(2,-.28*span,Y+.074*span,0,.118*span,.112*span,.106*span,color,0,9)
   part(3,.317*span,Y+.055*span,0,.19*span,.027*span,.117*span,color*.64,0,9)
   part(4,-.412*span,Y+.068*span,0,.112*span,.019*span,.035*span,.38,0,24)
   for(const j of [-1,1]){
     const n=j<0?10:20
     const angle=.19+glide*.54*sin(beat)-bend*j
     const outer=angle-.31+glide*.29*sin(beat-.8)
     const wing=.52*span
     const h=wing*sin(angle),v=j*wing*cos(angle)
     part(n,-.029*span,Y+h*.5,v*.5,.184*span,.056*span,.307*span,color*.87,-j*angle)
     const H=Y+h+.24*span*sin(outer),V=v+j*.24*span*cos(outer)
     part(n+1,.092*span,H,V,.117*span,.031*span,.29*span,color*.39,-j*outer)
     for(let f=0;f<3;f++)part(n+2+f,(.069+.06*f)*span,H+.104*span*sin(outer),V+j*.104*span*cos(outer),.044*span,.017*span,(.177-.023*f)*span,.016,-j*outer,16)
   }
   return
 }
 const day=!!flags,phase=r()*TAU,k=r(),bee=day&&k<.47
 const [X,Y,Z,vx,vz,spread,yaw]=insectPose([x-ox,y,z-oz],[rx-ox,rz,c-oz],t,phase,day,wind)
 if(!begin(X,Y,Z,yaw,vx,vz,bee?.034:.061))return
 const pulse=max(0,sin(t*3.74+phase))**4
 const warm=day?.8:.015+.985*pulse
 part(1,0,Y,0,bee?.009:.014,.004,.004,.03,0)
 part(2,.006,Y,0,.006,.0043,.0043,warm,0)
 if(day){
   part(3,-.009,Y+.001,0,.0039,.0036,.0039,.025,0,12)
   if(bee)for(let i=0;i<2;i++)part(4+i,.004*(i+1),Y,0,.0011,.0046,.0046,.028,0,12)
   for(const j of [-1,1]){
     const n=j<0?10:20
     part(n,-.0105,Y+.002,j*.0024,.00175,.0018,.0015,.015,0,12)
     part(n+1,-.014,Y+.0037,j*.0028,.0045,.00035,.00045,.03,0,12)
     part(n+2,-.003,Y-.003,j*.005,.00052,.00054,.005,.04,j*.52,12)
     part(n+3,.003,Y-.003,j*.005,.00052,.00054,.005,.04,j*.52,12)
   }
 }
 const angle=1.16+spread*(.74*sin(t*TAU*(bee?158:9.3)+k*8)-.47)
 const size=bee?.009:.015
 for(const j of [-1,1]){
   const n=j<0?30:40,h=size*sin(angle),v=j*size*cos(angle)
   if(bee){
     part(n,-.002,Y+h,v,.0031,.0004,.009,.73,-j*angle)
     part(n+1,.002,Y+h*.84,v*.84,.0028,.0004,.007,.51,-j*angle)
   }else{
     part(n,-.004,Y+h,v,.012,.0014,.017,day?.88:0,-j*angle)
     part(n+1,.008,Y+h*.79,v*.86,.009,.001,.014,day?.33:0,-j*angle)
     part(n+2,-.006,Y+h*1.69,v*1.69,.008,.0016,.006,day?.04:0,-j*angle)
   }
 }
}
export function flightPose(s,path){
 let angle,x,z,frame
 evaluate(s,path,(X,Y,Z,a)=>{angle=a;x=X;z=Z;return true},(id,u,y,v,w,h,l,tone,pitch)=>{
   if(id!==path[11])return
   const origin=districtVector([u,y,v],angle)
   origin[0]+=x;origin[2]+=z
   const d=sin(pitch),c=cos(pitch)
   const basis=[[1,0,0],[0,c,d],[0,-d,c]].map(v=>districtVector(v,angle))
   frame={origin,basis}
 })
 return frame
}

export function wildlife(s,habitat,scale,budget,begin,part,finish){
 const pinned=s.observedSite?.flight??s.inspect?.site?.flight
 if(!habitat&&!pinned||budget<22)return
 const amount=s.wildlife??(habitat?.wild||s.traffic||s.people?1:0)
 if(amount<=0||s.weather>.92)return
 const [cx,cy,cz]=s.target
 function emit(path,keep=false){
   if(matches(pinned,path)&&!keep)return false
   let px,active=false
   evaluate(s,path,(x,y,z,a,vx,vz,size)=>{
     px=keep?Infinity:scale*size/max(.025,hypot(x-cx,y-cy,z-cz))
     if(px<(path[0]===0?1.6:1.55))return false
     begin(x,z,a,vx,vz,path)
     return active=true
   },(id,u,y,v,w,h,l,tone,pitch,minPx=0)=>{
     if(px<=minPx)return
     part(u,y,v,w,h,l,9,path[0]===0?86:85,pitch,tone,id)
     budget--
   })
   if(active)finish()
   return active
 }
 const day=s.alt>-.05,wet=flightExposure(s)
 if(pinned)emit(pinned,true)
 if(!habitat)return
 if(day&&wet<.88)for(const f of habitat.flocks){
   const lane=laneRecord(s,f)
   const n=flightSize(lane,amount)
   for(let i=0;i<n;i++){
     if(budget<21)return
     const path=lane.slice();path[2]=i
     emit(path)
   }
 }
 if(wet>.45||habitat.desert&&!day||habitat.warm<.09)return
 let drawn=pinned?.[0]===1?1:0
 const nectar=habitat.nectar
 const candidates=nectar.map(([x,y,z],i)=>({i,d:(x-cx)**2+(y-cy)**2+(z-cz)**2})).sort((a,b)=>a.d-b.d)
 for(const {i} of candidates){
   if(budget<22||drawn>=round(7*amount*min(1,habitat.warm*2)))break
   if(emit(visitRecord(s,nectar[i],nectar[habitat.links?.[i]]||nectar[i],day)))drawn++
 }
}
export function insectPose(from,to,t,phase,day,wind=0){
 const [x,y,z]=from,[X,Y,Z]=to,dx=X-x,dz=Z-z
 const length=hypot(dx,Y-y,dz)
 const flight=.89+.66*length,leg=flight+1.72
 const time=t+phase,idx=Math.floor(time/leg),elapsed=time-idx*leg
 const sign=day&&idx%2?-1:1
 const u=day?max(0,min(1,(elapsed-.86)/flight)):.5+.5*sin(time)
 const q=u*u*u*(10+u*(-15+u*6)),f=sign>0?q:1-q
 const dq=30*u*u*(1-u)**2*(day?1/flight:.5*cos(time))
 const b=day?16*u*u*(1-u)**2:1
 const db=day?32*u*(1-u)*(1-2*u)/flight:0
 const a=t*2.16+phase,amp=(length<.001?.32:.091)+wind*.068
 const vx=dx*dq*sign+amp*(db*cos(a)-b*2.16*sin(a))
 const vz=dz*dq*sign+amp*(db*sin(a)+b*2.16*cos(a))
 // Turn into the next leg as the wings open. Instantaneous velocity
 // is undefined as a heading at the perch or at a hover reversal.
 // Blend the short arc, then allow a bounded turn into crosswind.
 const bearing=length<.001?phase-PI/2:atan2(sign*dx,sign*dz)
 const turn=bearing+PI/2-phase
 const lateral=vx*cos(bearing)-vz*sin(bearing)
 const forward=vx*sin(bearing)+vz*cos(bearing)
 const yaw=phase+b*(atan2(sin(turn),cos(turn))+atan2(lateral,max(.14,forward)))
 return [x+dx*f+b*amp*cos(a),y+(Y-y)*f+.009+b*(.32+.17*length+.09*sin(a*1.6)),
   z+dz*f+b*amp*sin(a),vx,vz,b,yaw]
}
