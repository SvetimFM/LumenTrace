// Displace water at the breast and behind the working foot. The two
// packets have opposite signs and the same spectral weight. The free
// surface, a nearby bird and a floating body all read this same source.
import {STRIDE,MODES} from './flock.js?v=a24778a34563'
import {shoalHistory} from './shoal.js?v=a24778a34563'
import {waterBase} from './water.js?v=a24778a34563'
import {propagate} from './wakes.js?v=a24778a34563'
import {WAKE} from './tyre-tracks.js?v=a24778a34563'
const {abs,min,max,sqrt,hypot,floor,cos,sin,exp,PI}=Math
const rate=4,duration=1.75
const states=new WeakMap()

// Allow for the body length and the furthest wave front at expiry.
export function nearWater(home,box,ox,oz){
 if(home.kind!=='water')return false
 const x=home.x-ox,z=home.z-oz,r=home.r+4
 return x>=box[0]-r&&x<=box[3]+r&&z>=box[2]-r&&z<=box[5]+r
}

// A moving body makes a pressure doublet. The wave-transfer term
// exp(-k*depth) suppresses short waves from small fish well below
// the surface. Net volume is zero at every sample. The two signs
// are evaluated by the existing wake code on both CPU and GPU.
function fishPassage(s,box,list,last){
 const first=last+1-rate*duration,at=shoalHistory(s,first/rate)
 if(!at)return
 for(let tick=first;tick<=last;tick++){
   const time=tick/rate
   for(const {body,state:p} of at(time).values()){
     const {L,since}=body
     if(time<=since)continue
     const x=p[0],z=p[2],r=min(.24,.35*L),k=2.4/r
     const speed=.5*sqrt(9.81/k),reach=L+speed*duration+2.5*(.75*r+.11*duration)
     if(x<box[0]-reach||x>box[3]+reach||z<box[2]-reach||z>box[5]+reach)continue
     const y=waterBase(s,x,z),depth=max(0,y-p[1])
     const fr=p[15]/sqrt(9.81*L)
     // Scale pressure with speed squared before limiting steepness.
     // Fade a sub-micrometre source out below the packet resolution.
     const force=min(.93,2.7*fr*fr)*exp(-k*depth)
     const micro=67000*r*force
     if(micro<1)continue
     const dx=sin(p[6]),dz=cos(p[6])
     const tail=.065*L*sin(2*PI*p[10])
     for(const sign of [-1,1]){
       const along=-sign*.31*L,side=sign>0?tail:0
       list.push({x:x+dx*along+dz*side,y,z:z+dz*along-dx*side,dx,dz,
         sign,k,r,speed,force:force*min(1,micro-1),time,fish:body.id})
     }
   }
 }
}

// box is a world-space volume in district coordinates. Pass the swept
// bounds of the physical bodies here, independent of camera and detail.
export function paddleField(s,groups,box){
 const list=[],ox=s.ox||0,oz=s.oz||0,last=floor(rate*s.time)
 for(const {home,row,count,flock,cues} of groups){
   if(!nearWater(home,box,ox,oz))continue
   let state=states.get(flock)
   if(!state)states.set(flock,state=new Float64Array(count*STRIDE))
   const width=row.size?.[0]??.3*row.long,r=min(.22,max(.058,.42*width))
   const k=2.4/r,speed=.5*sqrt(9.81/k),y=home.y+.004
   const reach=speed*duration+2.5*(.75*r+.11*duration)
   for(let tick=last+1-rate*duration;tick<=last;tick++){
     const time=tick/rate
     flock.at(time,cues??s.startles??[],state)
     for(let i=0;i<count;i++){
       const j=i*STRIDE,x=state[j]-ox,z=state[j+2]-oz
       const vx=state[j+3],vz=state[j+5],v=hypot(vx,vz)
       if(v<.015)continue
       const dx=sin(state[j+6]),dz=cos(state[j+6])
       const beat=sin(2*PI*state[j+10]),dabble=state[j+9]===MODES.dabble
       const force=min(.9,v/sqrt(9.81*r))*(dabble?.42:.74+.26*beat*beat)
       for(const sign of [-1,1]){
         const along=(sign<0?.23:-.24)*row.long,side=sign<0?0:.4*width*beat
         const a=x+dx*along+dz*side,b=z+dz*along-dx*side
         if(a<box[0]-reach||a>box[3]+reach||b<box[2]-reach||b>box[5]+reach)continue
         list.push({x:a,y,z:b,dx,dz,sign,k,r,speed,force,time,flock,i})
       }
     }
   }
 }
 fishPassage(s,box,list,last)
 if(!list.length)return null
 // One coefficient and one derivative for the shader's force and
 // the vertical velocity used by the buoyancy solver. The taper goes
 // flat at both ends, including the white water astern.
 function sample(out,x,z,now,radius=0,depth=0,own=null,index=-1,emit=null){
   for(const p of list){
     if(p.flock===own&&p.i===index)continue
     const t=now-p.time
     if(t<=0||t>=duration)continue
     if(!emit){
       const reach=t*(p.speed+.275)+1.875*p.r
       if(abs(x-p.x)>reach||abs(z-p.z)>reach)continue
     }
     const a=min(1,t/.125),b=min(1,(duration-t)/.5),fade=exp(-1.22*t)
     const rise=a*a*(3-2*a),fall=b*b*(3-2*b),weight=rise*fall*fade
     if(emit)emit(p.x,p.y,p.z,p.dx,p.dz,0,p.sign,p.r,t,0,p.force*weight,WAKE,p)
     else{
       const rate=fade*(48*a*(1-a)*fall-12*b*(1-b)*rise)-1.22*weight
       propagate(p,out,x,z,t,radius,depth,0,0,weight,rate)
     }
   }
   return out
 }
 sample.emit=emit=>sample(null,0,0,s.time,0,0,null,-1,emit)
 return sample
}
