// A swimming flock searches its home water. Each bird has a preferred
// foraging site. Local steering and contact determine the actual motion.
// Both moving and resting birds use the pose format in flock.js.
import {MODES,STRIDE} from './flock.js?v=a24778a34563'
import {paddling,SWIM} from './paddling.js?v=a24778a34563'
const {cos,exp,floor,hypot,max,min,PI,sin,sqrt}=Math,TAU=2*PI
const hash=(a,b=0,c=0)=>{const s=sin(a%9973*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
// under: how deep below the surface, 0 for whoever floats.
export function floatFlock({seed=1,count=6,row,home,under=0}){
 const speed=(row.speeds?.swim??.5)*(under?.7:.55),long=row.long??.5,r=max(.5,home.r-.5*long)
 const own=Array.from({length:count},(_,i)=>({a:TAU*(hash(seed,0,0)+(i+.30*hash(seed,i,1))/count),b:TAU*hash(seed,i,2),c:TAU*hash(seed,i,3),k:.7+.6*hash(seed,i,4),far:.35+.55*sqrt(hash(seed,i,5)),deep:.7+.6*hash(seed,i,6),rest:hash(seed,i,7)}))
 // One round takes as long as its length at this speed. All go the same way about, with
 // turns of their own, so that they pass and do not meet head on.
 const round=TAU*.62*r/speed,way=hash(seed,99)<.5?-1:1
 const P=[0,0]
 function place(q,t){
   // Now slower, now faster, never back.
   const w=way*TAU*(t/round)+q.a+min(.47,.04+1.45/count)*sin(TAU*q.k*t/(round*.71)+q.b)
   const d=r*q.far*(1+.22*sin(TAU*t/(round*1.31)+q.c))*.8
   P[0]=home.x+d*sin(w)+.1*r*sin(2.3*w+q.b);P[1]=home.z+d*cos(w)+.1*r*cos(1.7*w+q.c)
   return P
 }
 // How far a startle has driven them outward from where it was, and how fast.
 function driven(q,x,z,t,list){
   let u=0,v=0,fear=0
   for(const e of list){
     const age=t-e.time;if(age<0||age>23)continue
     const dx=x-e.at[0],dz=z-e.at[2],d=hypot(dx,dz,.36*long),reach=(under?3:2.2)*(row.shy??4)*.6*min(2,e.loud??1)
     if(d>reach+4)continue
     // Estimate a single arrival time at the undisturbed feeding site.
     const from=e.travels?place(q,e.time):null
     const delay=from?hypot(from[0]-e.at[0],from[1]-e.at[2])/343:0
     const s=age-delay
     if(s<0)continue
     const k=min(1,(reach+4-d)/4),go=(under?1-exp(-s*3.5):1-exp(-s*.9))*(e.travels?smooth(s/.34):1),back=1-smooth((s-6)/16)
     const m=k*go*back*min(r*.7,under?1.4:2.4);u+=dx/d*m;v+=dz/d*m;fear=max(fear,k*exp(-s*.8))
   }
   const clip=1/sqrt(1+(u*u+v*v)/((.7*r)**2))
   return [u*clip,v*clip,fear]
 }
 const group=paddling(count,long,r,speed,(i,t,list,p)=>{
   const q=own[i],a=place(q,t),x=a[0],z=a[1],m=list.length?driven(q,x,z,t,list):null
   const dx=x-home.x+(m?.[0]??0),dz=z-home.z+(m?.[1]??0),d=hypot(dx,dz)
   const k=d>.7*r?(.7*r+.3*r*(1-exp(-(d-.7*r)/(.3*r))))/d:1
   p[0]=dx*k;p[1]=dz*k;p[2]=m?.[2]??0
 })
 const at=(t,list,out)=>{
   const path=group(t,list)
   for(let i=0;i<count;i++){
     const q=own[i],o=i*STRIDE,h=i*SWIM,fear=path[h+5]
     const vx=path[h+2],vz=path[h+3],v=hypot(vx,vz)
     const bob=under?0:.012*sin(TAU*(t/2.3+q.rest))
     // Ducks look for food with the head under water, for some seconds in every minute.
     const period=34+20*q.rest,minute=t/period+q.rest
     const dip=!under&&row.dabbles!==false&&hash(seed+floor(minute),i,8)<.5?
       smooth(period*min(minute%1-.82,1-minute%1)/.72)*(1-smooth(fear*4)):0
     out[o]=home.x+path[h];out[o+1]=home.y-under*q.deep+bob;out[o+2]=home.z+path[h+1];out[o+3]=vx;out[o+4]=0;out[o+5]=vz
     out[o+6]=path[h+4];out[o+7]=0;out[o+8]=0;out[o+9]=dip?MODES.dabble:MODES.swim
     // Beats of the tail or the feet: as many as the way that lies behind needs.
     out[o+10]=(under?1.4:1.1)*q.k*speed*t/(.7*long)+q.a+3*fear;out[o+11]=0;out[o+12]=dip||min(1,.3+.5*v/(speed||1)+fear);out[o+13]=dip?(minute%1-.82)*period:t%60
   }
   return out
 }
 return {count,at}
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// Both a bird placed by hand and an entire flock ride the same water.
// Sample the immersed body, leaving out the head and feather tips.
export function rideWave(state,j,row,plane){
 const w=plane(state[j],state[j+1],state[j+2],state[j+6],.29*row.long,.34*(row.size?.[0]??.3*row.long))
 if(!w)return
 state[j+1]+=w.heave;state[j+7]=w.pitch;state[j+8]=w.heel
}
