import {bowOf,bowAt,hullContact} from './bow-flow.js?v=a24778a34563'
// A passing hull feels the same signed gravity waves that bend the
// reflection. Fit a plane to its waterline, excluding its own waves.
// No time integration here: a paused frame, a seek and a film sample
// each see the same support underneath the hull.
import {rollWash} from './bench.js?v=a24778a34563'
import {waterline} from './waterline.js?v=a24778a34563'
import {carried,roadY,WAKE} from './tyre-tracks.js?v=a24778a34563'
import {vehicles} from './vehicles.js?v=a24778a34563'
const {abs,atan,ceil,cos,exp,max,min,sin,sqrt}=Math
const smooth=u=>{const v=max(0,min(1,u));return v*v*(3-2*v)}

// See contact.wgsl for the spatial derivative, including the derivative
// of the spreading envelope. Precompute everything independent of place.
function packetInto(w,x,y,z,dx,dz,length,sign,r,t,duration,force){
 const k=2.4/r,phase=t*sqrt(9.81*k),front=.5*phase/k,width=.75*r+.11*t
 w.x=x;w.y=y;w.z=z;w.k=k;w.phase=phase;w.front=front;w.width=width;w.reach=front+2.5*width;w.core=min(.0025,.0625*r*r)
 w.dx=dx;w.dz=dz;w.length=length;w.sign=sign;w.r=r;w.t=t;w.duration=duration;w.force=force
 w.amplitude=-.067*r*sign*force*exp(-.09*t)*smooth(t/.19)*smooth((9.75-t)/1.75)/sqrt(1+front/r)
 return w
}
// The radial wave of a compact return patch. Encode it in the same
// coordinates as a boat's passage, including its small rounded centre.
export function returnWave(p,t,weight){
 return packetInto({},p.x,p.y,p.z,0,1,0,p.sign,p.r,t,0,p.force*weight)
}
export function waveHeight(w,x,z){
 if(w.C)return bowAt(w,x,z)
 return ripple(w,x,z)
}
function ripple(w,x,z){
 const d2=(x-w.x)**2+(z-w.z)**2+(w.core??min(.0025,.0625*w.r*w.r))
 if(d2>=w.reach*w.reach)return 0
 const r=sqrt(d2),s=(r-w.front)/w.width
 return abs(s)<2.5?w.amplitude*exp(-.86*s*s)*cos(w.k*r-w.phase):0
}

// One decoded passage for the neighbouring boats and the camera.
// Keep scratch only while its owner lives. A new solver sample or time
// invalidates the passage, even for a motionless boat.
const log=new WeakMap()
function passage(a,time){
 let p=log.get(a)
 if(!p){
   p={list:[],time:NaN}
   log.set(a,p)
 }
 const y=roadY(a)
 const way=a.way??a.travel
 if(p.step===a.step&&p.time===time&&p.x===a.x&&p.z===a.z&&p.y===y&&p.angle===a.angle&&p.kind===a.kind&&p.way===way&&p.track===a.trim?.track&&p.speed===a.speed&&p.vx===a.vx&&p.vz===a.vz)return p
 p.way=way;p.track=a.trim?.track;p.speed=a.speed;p.vx=a.vx;p.vz=a.vz
 p.time=time;p.step=a.step;p.x=a.x;p.z=a.z;p.y=y;p.angle=a.angle;p.kind=a.kind
 p.bow=bowOf(a,vehicles[a.kind],y)
 const r=p.bow?.force?p.bow.reach:-Infinity
 p.count=0;p.left=a.x-r;p.low=a.z-r;p.right=a.x+r;p.high=a.z+r
 const emit=(x,y,z,dx,dz,len,sign,r,t,duration,force)=>{
   if(t>=9.75)return
   const w=packetInto(p.list[p.count++]??={},x,y,z,dx,dz,len,sign,r,t,duration,force)
   p.left=min(p.left,x-w.reach);p.right=max(p.right,x+w.reach)
   p.low=min(p.low,z-w.reach);p.high=max(p.high,z+w.reach)
 }
 carried(a,p,true,1,emit)
 if(p.track)rollWash(a,time,emit)
 return p
}
export function wakeOf(a,time,reach,emit,hull=false){
 const p=passage(a,time)
 if(hull&&p.bow)hullContact(p.bow,reach,a,emit)
 for(let i=0;i<p.count;i++){
   const w=p.list[i]
   emit(w.x,w.y,w.z,w.dx,w.dz,w.length,w.sign,w.r,w.t,w.duration,w.force*reach,WAKE,a)
 }
}
// A loose object needs the fluid velocity as well as the waterline.
// Copy only the packets which could reach the active bodies before the
// next traffic sample. A camera or film can seek during that interval,
// reusing the traffic solver and its scratch without changing this field.
export function wakeField(list,time,box,interval){
 let packets,hulls
 for(const a of list){
   if(!a.car||vehicles[a.kind]?.plan!=='boat')continue
   const p=passage(a,time),b=p.bow
   if(b?.force){
     const reach=b.reach+Math.hypot(b.vx,b.vz)*interval
     if(b.x+reach>=box[0]&&b.z+reach>=box[2]&&b.x-reach<=box[3]&&b.z-reach<=box[5])
       (hulls??=[]).push(b)
   }
   for(let j=0;j<p.count;j++){
     const w=p.list[j],speed=.5*sqrt(9.81/w.k)
     const r=w.reach+(speed+.275)*interval
     if(w.x+r<box[0]||w.z+r<box[2]||w.x-r>box[3]||w.z-r>box[5])continue
     ;(packets??=[]).push({...w,speed})
   }
 }
 if(!packets&&!hulls)return null
 return (out,x,z,now,radius=0,depth=0)=>{
   if(hulls)for(const b of hulls)if(abs(b.y-out.level)<=.48)bowAt(b,x,z,out,now-time,radius,depth)
   if(packets)for(const w of packets)propagate(w,out,x,z,w.t+(now-time),radius,depth)
   return out
 }
}

// Orbital response at a point, shared by vessels and loose floating
// objects. A current carries the centre as well as the wave envelope.
export function propagate(w,out,x,z,t,radius,depth,east=0,north=0,weight=1,rate=0){
 if(t<=0||t>=9.75||abs(w.y-out.level)>.48)return
 const X=x-w.x-east,Z=z-w.z-north,r=sqrt(X*X+Z*Z+min(.0025,.0625*w.r*w.r))
 const k=w.k,omega=2*w.speed*k,front=w.speed*t,width=.75*w.r+.11*t,q=(r-front)/width
 if(abs(q)>=2.5)return
 // A disc of radius R has variance R²/4 on either axis. A Gaussian
 // with that moment filters out waves much shorter than the body.
 const ramp=t/.19,fade=(9.75-t)/1.75
 const spread=-.067*w.r*w.sign*w.force*exp(-.86*q*q-.09*t-.125*(k*radius)**2)/sqrt(1+front/w.r)
 const gain=spread*smooth(ramp)*smooth(fade)*weight
 const angle=k*r-omega*t,h=gain*cos(angle),cross=gain*sin(angle)
 const slope=(-k*cross-1.72*q*h/width)/r
 // Differentiate the full travelling envelope and its two tapers.
 const taper=ramp<1?6*ramp*(1-ramp)/.19:fade<1?-6*fade*(1-fade)/1.75:0
 const speed=h*(1.72*q*(w.speed+.11*q)/width-.09-.5*w.speed/(w.r+front))+
   omega*cross+spread*(taper*weight+smooth(ramp)*smooth(fade)*rate)*cos(angle)
 // Linear gravity-wave velocity is circular at the surface and
 // decays exponentially below it.
 const penetration=exp(-k*max(0,depth)),flow=omega*h*penetration/r
 out.height+=h;out.dx+=slope*X*penetration;out.dz+=slope*Z*penetration
 out.vy+=speed*penetration;out.vx+=flow*X;out.vz+=flow*Z
}
// A read-only sample of the water at one time, in district coordinates.
// Hulls, feet and floating animals can share a passage. Only a hull must
// leave out its own pressure field.
export function waterplane(boats,time){
 const trails=boats.map(a=>passage(a,time))
 // Eight numbers per cross section. Keep the coordinates and sums at
 // port and starboard, the breadth weight and the distance along the keel.
 let samples=new Float64Array(8*(boats.length?48:0))
 return (x0,y,z0,yaw,half,beam,own=-1)=>{
   const c=cos(yaw),d=sin(yaw)
   const ex=abs(c)*beam+abs(d)*half,ez=abs(c)*half+abs(d)*beam
   const n=max(own<0?3:5,ceil(2*half/.65)),scale=half?n/(2*half):0
   if(!trails.length)return null
   if(samples.length<8*n)samples=new Float64Array(8*n)
   let filled=false
   for(const p of trails){
     if(p===trails[own]||abs(p.y-y)>.48||p.left>x0+ex||p.right<x0-ex||p.low>z0+ez||p.high<z0-ez)continue
     for(let j=p.bow?.force?-1:0;j<p.count;j++){
       const w=j<0?p.bow:p.list[j],x=w.x-x0,z=w.z-z0
       const u=abs(c*x-d*z),v=d*x+c*z
       if(u>=beam+w.reach||abs(v)>=half+w.reach)continue
       const square=w.reach*w.reach-max(0,u-beam)**2
       if(square<=0)continue
       // Project this packet's disk onto the keel. At most that
       // interval of rows can contribute on either side. A micrometre
       // of slack only admits candidates. waveHeight tests the radius.
       const along=sqrt(square)+1e-6
       const lo=half?max(0,ceil((v-along+half)*scale-.5))*8:0
       const hi=half?min(n,ceil((v+along+half)*scale-.5))*8:n*8
       if(lo>=hi)continue
       if(!filled){
         for(let i=0;i<n;i++){
           const f=(2*i+1)/n-1,breadth=1-.68*f**4,u=breadth*beam,v=f*half
           const x=x0+v*d,z=z0+v*c,k=8*i
           samples[k]=x-u*c;samples[k+1]=z+u*d
           samples[k+2]=x+u*c;samples[k+3]=z-u*d
           samples[k+4]=samples[k+5]=0
           samples[k+6]=breadth;samples[k+7]=v
         }
         filled=true
       }
       if(j<0){
         for(let k=lo;k<hi;k+=8){
           samples[k+4]+=bowAt(p.bow,samples[k],samples[k+1])
           samples[k+5]+=bowAt(p.bow,samples[k+2],samples[k+3])
         }
       }else for(let k=lo;k<hi;k+=8){
         samples[k+4]+=ripple(w,samples[k],samples[k+1])
         samples[k+5]+=ripple(w,samples[k+2],samples[k+3])
       }
     }
   }
   if(!filled)return null
   // Sum the crests in their original order at every point, then
   // integrate the hull in pairs. The bow and stern are narrower.
   let total=0,moment=0,side=0,area=0,xx=0,zz=0
   for(let k=0;k<8*n;k+=8){
     const left=samples[k+4],right=samples[k+5],breadth=samples[k+6],v=samples[k+7],u=breadth*beam
     const sum=.5*breadth*(left+right)
     total+=sum;moment+=v*sum;side+=.5*breadth*u*(left-right)
     area+=breadth;xx+=breadth*u*u;zz+=breadth*v*v
   }
   return total||moment||side?{heave:total/area,pitch:atan(moment/zz),heel:atan(side/xx)}:null
 }
}
// Live traffic reuses its poses until the next sample. A distant
// silhouette can keep its posture for several pictures. Fit the new
// waterline on the first read by a rider, an actor or a pick. Leave
// every hull in the field, even when nobody needs its own response.
const pending=new WeakMap()
function defer(a,fit,index){
 let frame=pending.get(a)
 if(!frame){
   pending.set(a,frame={fit:null,index:0,value:null})
   Object.defineProperty(a,'swell',{configurable:true,enumerable:true,
     get(){
       if(frame.fit){
         frame.value=frame.fit(this,frame.index)
         frame.fit=null
       }
       return frame.value
     },
     set(value){frame.value=value;frame.fit=null}
   })
 }
 frame.index=index;frame.fit=fit
}
export function afloat(boats,time,load=null,live=false){
 const plane=waterplane(boats,time)
 const fit=(a,i)=>{
   const y=roadY(a),{L,B}=waterline(vehicles[a.kind])
   const wake=plane(a.x,y,a.z,a.angle,L,B,i)
   return load?load(a.x,y,a.z,a.angle,L,B,wake):wake
 }
 for(let i=0;i<boats.length;i++){
   const a=boats[i]
   if(live)defer(a,fit,i)
   else a.swell=fit(a,i)
 }
}
