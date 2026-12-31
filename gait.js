// How people walk. The solver (traffic.js) says where a body is at each tick of
// the lattice. This keeps the feet: which one is down, where it was put down, and
// how far the next step has come. The phase follows the way that somebody has
// covered, never the clock, and a foot that is down stays on its print.
//
// A step is as long as people of that size make it at that speed. The angles of the
// foot, the knee and the pelvis are those that were measured (strides.js); knees
// and hips then follow from where the feet and the pelvis are.
import {strides,strideSpeed} from './strides.js?v=a24778a34563'
import {bodyOf,skeletonOf} from './people.js?v=a24778a34563'
import {agesOf} from './wardrobe.js?v=a24778a34563'
const {abs,min,max,sqrt,sin,cos,floor,ceil,atan2,PI,hypot}=Math
const RAD=PI/180
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
export const round=a=>a-2*PI*Math.round(a/(2*PI))

// Steps of 21 adults at five speeds (Murakami and Otaka 2017, J Phys Ther Sci
// 29:722, table 1): .43 m at .19 m/s, .47 at .35, .58 at .82, .70 at 1.32 and .87
// at 1.97. That is a line, here for legs of any length. Who runs keeps the rate
// and lengthens the step.
const G=9.81,RUN=2.15
export const legOf=s=>s.thigh+s.shin+s.ankle
export function stepOf(v,leg){
 const walk=leg*(.4535+.8195*min(v,RUN)/sqrt(G*leg))
 return v>RUN?max(walk,v/(2.72*sqrt(.87/leg))):walk
}
// Curves are sums of waves. Many people ask for the same few numbers in a frame.
function curve(name,p,x){
 const [c,d]=strides[name],e=max(-.3,min(.35,x-strideSpeed)),w=2*PI*p,c1=cos(w),s1=sin(w)
 let y=c[0]+d[0]*e,cn=1,sn=0
 for(let n=1;n<c.length;n+=2){
   const t=cn*c1-sn*s1
   sn=sn*c1+cn*s1;cn=t
   y+=(c[n]+d[n]*e)*cn+(c[n+1]+d[n+1]*e)*sn
 }
 return y*RAD
}
export const measured=curve
// How far a walk has turned into a run.
const runs=v=>smooth((v-1.95)/.5)
// The share of its cycle that a foot is down: less the faster.
const downFor=x=>.62-.1*(x-strideSpeed)

// --- from tick to tick ---------------------------------------------------
// Ten numbers for each walker behind the eight of the solver: the steps made (a
// foot comes down at every whole number, the left one at the even ones), where
// the left and the right foot were put down last and how they point, where the
// body heads, and where the foot in the air is going to come down.
const legs=new Map()
function profile(seed,role){
 const key=role?seed+role:seed
 let l=legs.get(key)
 if(!l){
   if(legs.size>8192)legs.clear()
   const s=skeletonOf(bodyOf(seed,agesOf(role,seed)))
   legs.set(key,l={leg:legOf(s),height:s.stature})
 }
 return l
}
const leg=(seed,role)=>profile(seed,role).leg
export const heightOf=(seed,role)=>profile(seed,role).height
const OUT=.1
// Feet are a hand apart in a walk and as wide as the hips in whoever stands.
const apart=v=>.05+.045*smooth(1-v/.5)
// Where foot k should come down, with `steps` still to go: half a step ahead of
// where the body is by then. But not further ahead than the body would still go
// if it slowed down gently, so that whoever stops has the feet below. go: where the
// body goes, which is back or aside while somebody turns a pram round. each: how far
// it comes with every step.
const wish=[0,0]
function wished(k,steps,l,x,z,a,v,go=a,each=stepOf(v,l)){
 const far=v*v/.3,on=min(steps*each,far)+min(.5*stepOf(v,l),far),m=(k?1:-1)*apart(v)
 wish[0]=x+on*sin(go)+m*cos(a);wish[1]=z+on*cos(go)-m*sin(a)
}
function print(data,j,k,x,z,a){
 const i=j+9+3*k
 data[i]=x;data[i+1]=z;data[i+2]=a+(k?OUT:-OUT)
}
export function startWalk(data,j,seed,x,z,a,v,role){
 const l=leg(seed,role),still=v<.12,phase=still?2:2+2*(seed*7919%1),n=floor(phase),f=phase-n,back=still?0:stepOf(v,l)
 for(const [k,u] of [[n&1,f],[1-n&1,1+f]]){
   wished(k,0,l,x-u*back*sin(a),z-u*back*cos(a),a,v)
   print(data,j,k,...wish,a)
 }
 wished(1-n&1,1-f,l,x,z,a,v)
 data[j+8]=phase;data[j+15]=a;data[j+16]=wish[0];data[j+17]=wish[1]
}
// From the state `old` to `data`, in which the solver has already written where
// the body is now and how fast it goes. led: where whoever pushes something is headed.
export function walkOn(data,j,old,seed,toward,dt,led,role){
 const l=leg(seed,role),x0=old[j+1],z0=old[j+2],x=data[j+1],z=data[j+2],way=hypot(x-x0,z-z0),v=way/dt
 // Bodies head where they go, and turn at the pace of somebody who turns.
 const goal=v>.35?atan2(x-x0,z-z0):toward,a0=old[j+15],most=dt*(v>.35?3.4:2.6)
 // Exact first-order response over the tick. An Euler step at 8 Hz
 // passes almost all of the heading noise from two rounded endpoints
 // into the body when a moving district changes its floating origin.
 const a=led===undefined?a0+max(-most,min(most,round(goal-a0)*(-Math.expm1(-7*dt)))):a0+round(led-a0)
 // Speed eases, so that steps do not change their length in the air.
 const s0=old[j+4],s=s0+max(-2.6*dt,min(2.6*dt,v-s0)),from=old[j+8]
 for(let i=8;i<18;i++)data[j+i]=old[j+i]
 const L=stepOf((s0+s)/2,l),go=v<.05?a:atan2(x-x0,z-z0)
 let on=way/L
 if(v>=.12){
   // Whoever sets off or turns back leaves a foot behind that is still down. They
   // make the next step sooner, as far as anybody can.
   const A=floor(from)&1,part=from-floor(from)
   let late=0
   for(let k=0;k<2;k++)if(k===A||part<.24){
     const i=j+9+3*k,past=((x-old[i])*(x-x0)+(z-old[i+1])*(z-z0))/way
     late=max(late,(past+min(.5*L,s*s/.3))/L-(part+(k===A?0:1)+on)-.15)
   }
   on+=max(0,min(late,2.6*dt-on))
 }
 const each=way/on||L
 let to=from+on
 if(v<.12){
   // Standing still: finish the step, and close up feet that are apart.
   let far=0
   for(const k of [0,1]){
     const i=j+9+3*k,dx=old[i]-x,dz=old[i+1]-z,c=cos(a),d=sin(a),m=k?1:-1
     far=max(far,abs(dx*d+dz*c)/.13,abs(dx*c-dz*d-m*.095)/.1,abs(round(old[i+2]-a-m*OUT))/.5)
   }
   to=far>1?from+1.7*dt:min(ceil(from-1e-9),from+1.7*dt)
 }
 // The landing place follows the wish, freely while the foot is still down and
 // hardly any more just before it comes down.
 const n=floor(to),struck=n>floor(from),f=struck?(n-from)/(to-from):1
 const k=struck?n&1:1-n&1,u=struck?2:1+to-n,h=(u-1.24)/.76,X=x0+f*(x-x0),Z=z0+f*(z-z0),A=a0+f*(a-a0),V=s0+f*(s-s0)
 wished(k,2-u,l,X,Z,A,V,go,each)
 const dx=wish[0]-old[j+16],dz=wish[1]-old[j+17],off=hypot(dx,dz),free=h<.15?9:(3*(1-h)+.1)*f*dt,share=off>free?free/off:1
 const lx=old[j+16]+share*dx,lz=old[j+17]+share*dz
 if(struck){
   print(data,j,k,lx,lz,A)
   wished(1-k,1+n-to,l,x,z,a,s,go,each)
   data[j+16]=wish[0];data[j+17]=wish[1]
 }else{data[j+16]=lx;data[j+17]=lz}
 data[j+4]=s;data[j+8]=to;data[j+15]=a
}
// The state between two ticks, `f` of the way from the first to the second.
// Bodies move along a line. A foot stays on its print until it comes down again.
export function walkAt(out,p,q,j,f){
 const lerp=i=>p[j+i]+f*(q[j+i]-p[j+i]),from=p[j+8],phase=lerp(8),n=floor(q[j+8]+1e-12)
 const strikes=n>floor(from+1e-12),struck=strikes&&phase>=n-1e-9
 out.phase=struck?max(phase,n):phase;out.pace=lerp(4);out.heading=lerp(15)
 for(let k=0;k<2;k++){
   const s=struck&&(n&1)===k?q:p,i=j+9+3*k
   out.prints[k][0]=s[i];out.prints[k][1]=s[i+1];out.prints[k][2]=s[i+2]
 }
 const i=strikes&&!struck?j+9+3*(n&1):j+16,g=struck?1:strikes?(phase-from)/(n-from):f
 out.land[0]=p[j+16]+g*(q[i]-p[j+16]);out.land[1]=p[j+17]+g*(q[i+1]-p[j+17])
 return out
}
export const newWalk=()=>({phase:0,pace:0,heading:0,prints:[[0,0,0],[0,0,0]],land:[0,0]})

// --- from the state to a posture -----------------------------------------
// The ground under a sole that is set down at x, z and points along yaw: how
// high it is below the ankle, how it slopes, and how far ahead the foot has to be
// moved. At an edge a foot rests on the higher side, if it has enough of it.
// Whoever would stand on the tips of the toes puts the foot in front of the step.
const hold={y:0,slope:0,on:0}
function foothold(s,ground,x,z,yaw){
 const c=cos(yaw),d=sin(yaw),at=v=>ground(x+v*d,z+v*c),{heel,toe}=s,len=heel+toe,low=at(-heel),high=at(toe),rise=high-low
 hold.on=0;hold.slope=0;hold.y=low
 if(!rise)return hold
 if(abs(rise)<.16*len){
   hold.slope=atan2(rise,len);hold.y=low+rise*heel/len
   return hold
 }
 let a=-heel,b=toe
 for(let i=0;i<5;i++){const m=(a+b)/2;if(abs(at(m)-low)<abs(rise)/2)a=m;else b=m}
 const held=rise>0?toe-a:b+heel
 if(held<.45*len){hold.on=rise>0?-held-.03:held+.03;hold.y=min(low,high)}else hold.y=max(low,high)
 return hold
}
// Where the sole is `e` of the way from one place to the next: how far ahead, as
// a share, and how high. It goes along a string that is drawn tight over every
// edge below, so that no toe goes through a step.
const string=[],swung=[0,0]
function over(s,ground,x0,z0,y0,x1,z1,y1,e){
 const l=hypot(x1-x0,z1-z0),d=(x1-x0)/(l||1),c=(z1-z0)/(l||1)
 // Two centimetres more than the sole, as edges are found to one.
 const toe=s.toe+.02,heel=s.heel+.02,top=v=>{const x=x0+v*d,z=z0+v*c;return max(ground(x+toe*d,z+toe*c),ground(x-heel*d,z-heel*c))}
 let n=0,last=y0,edges=false
 // Only the points that the string touches.
 const put=(v,y)=>{
   while(n>3&&(string[n-2]-string[n-4])*(y-string[n-3])>=(string[n-1]-string[n-3])*(v-string[n-4]))n-=2
   string[n++]=v;string[n++]=y
 }
 put(0,y0)
 for(let i=1;i<=6;i++){
   const g=i<6?top(l*i/6):y1
   if(abs(g-last)>.03){
     // Where the edge is, to a centimetre or so.
     let a=l*(i-1)/6,b=l*i/6
     for(let k=0;k<4;k++){const m=(a+b)/2;if(abs(top(m)-last)<abs(g-last)/2)a=m;else b=m}
     put(g>last?a:b,max(g,last));edges=true
   }
   put(l*i/6,g);last=g
 }
 swung[0]=e;swung[1]=y0+e*(y1-y0)
 if(!edges)return
 let all=0
 for(let i=2;i<n;i+=2)all+=hypot(string[i]-string[i-2],string[i+1]-string[i-1])
 let way=e*all
 for(let i=2;i<n;i+=2){
   const v=string[i]-string[i-2],y=string[i+1]-string[i-1],w=hypot(v,y)
   if(way<=w||i===n-2){
     const f=w?min(1,way/w):1
     swung[0]=l?(string[i-2]+f*v)/l:e;swung[1]=string[i-1]+f*y
     return
   }
   way-=w
 }
}
// The sole reaches from the heel behind the ankle to the toes ahead of it.
// Whoever lifts the toes stands on the edge of the heel, and the other way
// round. So the ankle is: how far ahead of its flat place, how high.
const ankle=[0,0],FLAT=.035
function roll(s,t,slope){
 const edge=t>0?-s.heel:s.toe,c=cos(t+slope),d=sin(t+slope)
 // The edge stays where it is on the ground and the ankle turns about it.
 ankle[0]=edge*cos(slope)-edge*c-s.ankle*d
 ankle[1]=edge*sin(slope)-edge*d+s.ankle*c
}
// The posture of whoever walks or stands, in the frame of the body at x, z that
// heads along w.heading. ground(x,z): how high the floor is there.
export function walking(p,s,w,x,z,ground,time,seed){
 const {phase,pace,heading,prints,land:[X,Z]}=w,l=legOf(s),speed=pace/sqrt(G*l),run=runs(pace),lively=smooth(pace/.55)
 const n=floor(phase+1e-9),frac=max(0,phase-n),A=n&1,c=cos(heading),d=sin(heading)
 // In a run each foot is down for a third of the cycle, and for a moment none
 // is. The angles keep their places in the step.
 const walk=2*downFor(speed),down=walk+run*(.72-walk),ramp=max(.14,down-1)
 const place=u=>u<down?u*walk/down/2:1-(2-u)/(2-down)*(1-walk/2)
 const heights=[0,0],loads=[0,0]
 for(let k=0;k<2;k++){
   const u=k===A?frac:1+frac,m=k?1:-1,q=prints[k],f=p.foot[k]
   let t=lively*curve('foot',place(u),speed),yaw=q[2],lift=0
   // Between strike and push the sole lies flat.
   t=t<0?min(0,.86*t+FLAT):max(0,t-FLAT)
   foothold(s,ground,q[0],q[1],yaw)
   let {y:g,slope}=hold,px=q[0]+hold.on*sin(yaw),pz=q[1]+hold.on*cos(yaw)
   if(u<down)loads[k]=smooth(min(u,down-u)/ramp)
   else{
     // In the air. The place of the sole goes from the last print to the next, as
     // the measured angles have it at any speed, and stands still at both ends.
     // The foot rolls over its edge on top of that. So no toe drags.
     const h=(u-down)/(2-down),to=heading+m*OUT
     foothold(s,ground,X,Z,to)
     const x1=X+hold.on*sin(to),z1=Z+hold.on*cos(to)
     over(s,ground,px,pz,g,x1,z1,hold.y,1-(1-h**1.7)**1.8)
     const e=swung[0]
     g=swung[1];px+=e*(x1-px);pz+=e*(z1-pz)
     yaw+=round(to-yaw)*smooth(h);slope+=e*(hold.slope-slope)
     lift=sin(PI*h)*(.012+lively*(.012+.05*(1-h)**3)+.07*run)
   }
   roll(s,t,slope)
   px+=ankle[0]*sin(yaw);pz+=ankle[0]*cos(yaw)
   const dx=px-x,dz=pz-z
   f.u=dx*c-dz*d;f.v=dx*d+dz*c;f.y=g+ankle[1]+lift;f.yaw=yaw-heading;f.lean=-t-slope
   heights[k]=g
 }
 // The pelvis rides on whichever leg carries, with the knee as bent as it was
 // measured. The other leg follows. In a run it falls and rises on its own.
 const level=heights[1-A]+(heights[A]-heights[1-A])*smooth(frac*1.15),most=(s.thigh+s.shin)*.9985
 const turn=lively*curve('turn',(A?frac:1+frac)/2,speed),sway=.017*lively*(1-run)*(A?1:-1)*sin(PI*frac)
 let y=.02*(level+s.ankle+.95*most),sum=.02,top=9
 for(let k=0;k<2;k++){
   const m=k?1:-1,u=k===A?frac:1+frac,f=p.foot[k]
   const off=(f.u-sway-m*s.hips*cos(turn))**2+(f.v-m*s.hips*sin(turn))**2
   // No leg is longer than it is. But rather than go down on the other knee people
   // drag a foot along that they left too far behind.
   top=min(top,max(f.y+sqrt(max(.05,most*most-off)),min(heights[0],heights[1])+s.ankle+.86*most))
   if(u>=down)continue
   const bent=max(.03,lively*curve('knee',place(u),speed)+.06*(1-lively))
   y+=loads[k]*(f.y-heights[k]+level+sqrt(max(.1,s.thigh**2+s.shin**2+2*s.thigh*s.shin*cos(bent)-off)));sum+=loads[k]
 }
 y=min(top,y/sum*(1-run)+run*(level+s.ankle+most*(.93+.035*sin(2*PI*(frac-.18)))))
 const breath=.004*sin(time*1.5+seed*40)
 p.hips[0]=sway;p.hips[1]=y;p.hips[2]=-.01*(1-lively);p.slump=0
 p.yaw=-turn;p.lean=.03+.02*lively
 p.chestYaw=.55*turn;p.chestLean=.02+.035*lively*min(1.6,speed/.44)+.09*run+breath
 p.headYaw=.3*sin(seed*57+time*.21)*sin(seed*91+time*.083);p.headLean=.04+.02*sin(seed*33)
 p.knees=.05;p.upright=0;p.elbows[0]=.35;p.elbows[1]=-1;p.elbows[2]=-.5
 // Each arm swings with the other leg.
 const swing=lively*(.12+.62*speed)*(1-run)+.62*run
 for(let k=0;k<2;k++){
   const u=k===A?frac:1+frac,b=cos(PI*u),arm=p.arm[k]
   p.hand[k]=null
   arm.ahead=-swing*b+.02;arm.out=max(.09,s.out??0)+.03*sin(seed*17+k)+.06*run
   arm.bend=(.2+.1*lively+.55*swing*max(0,-b))*(1-run)+1.5*run
   p.grip[k]=-.08;p.hold[k]=+(run>.5)
 }
 return p
}
