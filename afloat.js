// Whoever swims in one place: ducks and swans on the water, fish below it. Each follows a slow
// closed way of its own within the free water of its home, which is known for all times.
// What frightens them pushes the ways apart for a while: ducks paddle off, fish dart.
// The numbers of an animal are those of a bird on a square (flock.js).
import {MODES,STRIDE} from './flock.js?v=1f299a82ae99'
const {abs,atan2,ceil,cos,exp,floor,hypot,max,min,PI,sin,sqrt}=Math,TAU=2*PI
const hash=(a,b=0,c=0)=>{const s=sin(a%9973*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
// under: how deep below the surface, 0 for whoever floats.
export function floatFlock({seed=1,count=6,row,home,under=0}){
 const speed=(row.speeds?.swim??.5)*(under?.7:.55),long=row.long??.5,r=max(.5,home.r-.5*long)
 const own=Array.from({length:count},(_,i)=>({a:TAU*hash(seed,i,1),b:TAU*hash(seed,i,2),c:TAU*hash(seed,i,3),k:.7+.6*hash(seed,i,4),far:.35+.55*sqrt(hash(seed,i,5)),deep:.7+.6*hash(seed,i,6),rest:hash(seed,i,7)}))
 // One round takes as long as its length at this speed. All go the same way about, with
 // turns of their own, so that they pass and do not meet head on.
 const round=TAU*.62*r/speed,way=hash(seed,99)<.5?-1:1
 const P=[0,0]
 function place(q,t){
   // Now slower, now faster, never back.
   const w=way*TAU*q.k*(t/round)+q.a+.5*sin(TAU*t/(round*.71)+q.b)
   const d=r*q.far*(1+.22*sin(TAU*t/(round*1.31)+q.c))*.8
   P[0]=home.x+d*sin(w)+.1*r*sin(2.3*w+q.b);P[1]=home.z+d*cos(w)+.1*r*cos(1.7*w+q.c)
   return P
 }
 // How far a startle has driven them outward from where it was, and how fast.
 function driven(x,z,t,list){
   let u=0,v=0,fear=0
   for(const e of list){
     const s=t-e.time;if(s<0||s>40)continue
     const dx=x-e.at[0],dz=z-e.at[2],d=hypot(dx,dz)||1,reach=(under?3:2.2)*(row.shy??4)*.6*min(2,e.loud??1)
     if(d>reach+4)continue
     const k=min(1,(reach+4-d)/4),go=under?1-exp(-s*3.5):1-exp(-s*.9),back=1-smooth((s-10)/28)
     const m=k*go*back*min(r*.7,under?1.4:2.4);u+=dx/d*m;v+=dz/d*m;fear=max(fear,k*exp(-s*.8))
   }
   return [u,v,fear]
 }
 function hold(x,z){
   const dx=x-home.x,dz=z-home.z,d=hypot(dx,dz),k=d>.7*r?(.7*r+.3*r*(1-exp(-(d-.7*r)/(.3*r))))/d:1
   return [home.x+dx*k,home.z+dz*k]
 }
 const at=(t,list,out)=>{
   for(let i=0;i<count;i++){
     const q=own[i],o=i*STRIDE,e=.15,go=s=>{const p=place(q,s),x=p[0],z=p[1],m=list.length?driven(x,z,s,list):[0,0,0];return [...hold(x+m[0],z+m[1]),m[2]]}
     const a=go(t-e),b=go(t),c=go(t+e),vx=(c[0]-a[0])/(2*e),vz=(c[1]-a[1])/(2*e),v=hypot(vx,vz)
     const bob=under?0:.012*sin(TAU*(t/2.3+q.rest))
     // Ducks look for food with the head under water, for some seconds in every minute.
     const minute=t/(34+20*q.rest)+q.rest,dip=!under&&row.dabbles!==false&&hash(seed+floor(minute),i,8)<.5&&minute%1>.82&&b[2]<.05
     out[o]=b[0];out[o+1]=home.y-under*q.deep+bob;out[o+2]=b[1];out[o+3]=vx;out[o+4]=0;out[o+5]=vz
     out[o+6]=atan2(vx,vz);out[o+7]=0;out[o+8]=0;out[o+9]=dip?MODES.peck:MODES.swim
     // Beats of the tail or the feet: as many as the way that lies behind needs.
     out[o+10]=(under?1.4:1.1)*q.k*speed*t/(.7*long)+q.a+3*b[2];out[o+11]=0;out[o+12]=min(1,.3+.5*v/(speed||1)+b[2]);out[o+13]=dip?(minute%1-.82)*(34+20*q.rest):t%60
   }
   return out
 }
 return {count,at}
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
