// A strip of canvas hanging from a horizontal roller. Wind and rain
// come from the same history as the pavement, tyres and jets. Gravity
// acts at half length, I/m=L²/3. The material properties below
// are assumptions for a freely moving, weighted hem.
import {deflection,gusts} from './jet-wind.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {rainfall} from './weather.js?v=a24778a34563'
const {hypot,atan,atan2,sin,cos,sqrt,exp,PI,min,max}=Math
const ice=200+substanceId('ice')
const length=.208,gravity=9.81,kg=.53,drag=.57,loss=3.1
export const flap=length
const w2=1.5*gravity/length,ring=sqrt(w2-loss*loss),keep=6
// Pressure along a common weather front. Spatial phase is continuous
// across two neighbouring shops, even on opposite sides of the street.
const frequency=4.3
function project(a,v){
 const n=(a.nx-.36*a.nz)/hypot(1,.36),pressure=drag*v*v*n*Math.abs(n)
 return atan(pressure/(kg*gravity))
}
// Steady sinusoidal transfer, including the phase lag at the hem.
const d=w2-frequency*frequency,b=2*loss*frequency
const gain=w2/hypot(d,b),lag=atan2(b,d)
function swing(a,t,change){
 const theta=project(a,change.speed)
 const beta=.185*theta*(1-Math.abs(theta)*2/PI)*gain
 const phase=frequency*t-.63*a.east+.2268*a.north-lag
 const forced=theta+beta*sin(phase)
 const age=t-change.at
 if(age>=keep)return forced
 if(age<=0)return 0
 const old=phase-frequency*age,x=theta+beta*sin(old),v=frequency*beta*cos(old)
 return forced-exp(-loss*age)*(x*cos(ring*age)+(v+loss*x)*sin(ring*age)/ring)
}
export function frontsAt(s,sky){
 const tape=[],t=s.time
 rainfall(s,sky,t-keep,t,(at,rain,speed)=>{
   if(tape.at(-1)?.speed!==speed)tape.push({at,speed})
 },true)
 return tape
}
export function hem(a,t,tape){
 let angle=0
 for(let i=0;i<tape.length;i++){
   const p=tape[i]
   angle+=swing(a,t,p)
   if(i)angle-=swing(a,t,{at:p.at,speed:tape[i-1].speed})
 }
 return max(-1.49,min(1.49,angle))
}
// The roller is fixed. The weight is the stitched seam at the
// lower edge. Both are part of the ordinary shadow and reflection pass.
export function drawShades(s,sky,shades,scale,room,start,part,finish){
 if(!shades?.length||room<=0)return
 const tape=frontsAt(s,sky)
 for(const a of shades){
   if(room<=0)break
   const {x,z,low,nx,nz,w,cloth,trim}=a
   const r=hypot(x-s.target[0],low-s.target[1],z-s.target[2])
   if(r>min(180,.22*scale+12))continue
   const angle=hem(a,s.time,tape),c=cos(angle),v=sin(angle)
   start(x,z,atan2(-nx,-nz),cloth[0],0)
   part(0,low-.5*length*c,-.5*length*v,w,length/2,.012,7,cloth[1],angle)
   room--
   if(room&&r<scale/24){
     part(0,low-length*c,-length*v,w+.002,.014,.015,7,trim[1],angle,trim[0])
     room--
   }
   finish()
 }
}

// Project a metre of cloth onto the ground along the rainfall. Rain
// crosses the sheet, reaches the outer edge, then soaks away on the
// pavement. C' = input - C/u, G' = C/u - G/v in kg per metre of hem.
// Computed for the actual weather intervals, including across a seek.
export const SHADE=-1,travel=.81,drain=9
export const rainSpeed=6.2
// Exact antiderivative of the wind modulation under an exponential
// response. The same two coefficients serve every direction of wall.
function sideMoment(phase,k,tau){
 return tau*(1+.23*(sin(phase)-k*cos(phase))/(1+k*k))
}
// Resolve one history per district. Values 0..3 are rain and wind
// moments for two residence times. The last pair accumulates input
// without loss, so two queries give the volume in a falling parcel.
export function rainHistory(s,sky){
 const now=s.time,phase=((s.seed??0)%997)*.0063,segments=[]
 function advance(p,t){
   const dt=t-p.at,v=p.state.slice()
   for(let i=0;i<4;i+=2){
     const h=i?drain:travel,f=exp(-dt/h)
     v[i]=f*v[i]+p.rate*h*(1-f)
     v[i+1]*=f
     if(p.speed)v[i+1]+=p.speed*(sideMoment(.81*t+phase,.81*h,h)-f*sideMoment(.81*p.at+phase,.81*h,h))
   }
   v[4]+=p.rate*dt
   if(p.speed)v[5]+=p.speed*(dt+.23*(cos(.81*p.at+phase)-cos(.81*t+phase))/.81)
   return v
 }
 rainfall(s,sky,now-25*drain,now,(at,total,wind,rate)=>{
   const old=segments.at(-1),speed=rate*.25*wind/rainSpeed
   if(old&&old.rate===rate&&old.speed===speed)return
   const state=old?advance(old,at):[0,0,0,0,0,0]
   segments.push({at,rate,speed,state})
 })
 return t=>{
   for(let j=segments.length-1;j>=0;j--){
     const p=segments[j]
     if(t>=p.at)return advance(p,t)
   }
   return [0,0,0,0,0,0]
 }
}
export const wetCloth=(s,sky)=>rainHistory(s,sky)(s.time)
function section(a,flow,i){
 return max(0,a.out*flow[i]-(a.top-a.low)*(a.nx-.36*a.nz)*flow[i+1])
}
export function runoff(a,flow){
 const held=section(a,flow,0)
 return {held,line:max(0,(section(a,flow,2)-held)*drain/(drain-travel)),rate:held/travel}
}
export const flight=a=>sqrt(2*(a.low-a.level)/gravity)
export const released=(a,flow)=>section(a,flow,4)-section(a,flow,0)
// A sheared parallelogram below the shade and a tent distribution
// normalised to unit width along its edge. See optics/contact.wgsl.
// Water already on the ground stays where it hit. At any earlier
// date, the mass surviving to now is the line storage at that date
// times exp(-age/drain). Differences over successive dates give the
// contribution of an interval of arrivals, complete with the travel
// and storage times. Split only the short intervals where the drop
// actually flies through a change in wind. Use up to eight centroids
// across the line, conserving both total mass and lateral moment.
const memory=20*drain
export function landingLines(a,now,span,history,wind,line){
 const dx=t=>deflection(wind,t,span)
 if(wind.length<2||line<1e-8)return [[dx(now),line]]
 const begin=now-memory,dates=[begin,now]
 for(let i=1;i<wind.length;i++){
   const t=wind[i].at
   if(t+span<=begin||t>=now)continue
   for(let j=0;j<=12;j++){
     const q=t+span*j/12
     if(q>begin&&q<now)dates.push(q)
   }
 }
 if(dates.length===2)return [[dx(now),line]]
 dates.sort((x,y)=>x-y)
 const bins=[]
 let last=begin,before=0
 for(const date of dates){
   if(date<=last)continue
   const next=date===now?line:min(line,runoff(a,history(date-span)).line*exp((date-now)/drain))
   const m=next-before
   if(m>0){
     const centre=(last+date)*.5
     const x=(dx(last)+4*dx(centre)+dx(date))/6
     const slot=min(7,Math.floor(x*8/(.255*span*span)))
     const b=bins[slot]??=[0,0]
     b[0]+=x*m;b[1]+=m
     before=next
   }
   last=date
 }
 return bins.filter(Boolean).map(([x,m])=>[x/m,m])
}
// A hand-set finish can wet an entire street without rain having
// fallen. Only atmospheric water has been intercepted by the roof.
function recentWeather(s,sky){
 const initial=s.journal?.initial
 return sky.rain>0||sky.snowing>0||s.forecast===4||s.forecast===7||
   initial&&['forecast','weatherStrength','record'].some(k=>Object.hasOwn(initial,k))
}
export function awningContacts(s,sky,shades,emit){
 if(!shades?.length||!recentWeather(s,sky)&&!s.past)return
 const [x,,z]=s.target
 let history,wind,projected,sheltered
 for(const a of shades){
   if((x-a.x)**2+(z-a.z)**2>100**2)continue
   if(!history){
     history=rainHistory(s,sky)
     const flow=history(s.time)
     // Film integrates recent rain. Use the arriving liquid's mean
     // inclination so its shelter moves gradually with the gust.
     sheltered=sky.lying>0&&(sky.snowing>0||s.past?.[3]>0)||sky.film>.003&&(flow[4]>0||sky.rain>0||s.past?.[1]>0)
     projected=flow[2]>1e-10&&sky.fall>=0?{drift:rainSpeed*flow[3]/flow[2],fall:1}:sky
   }
   const span=flight(a),{line}=runoff(a,history(s.time-span))
   if(!(sheltered||line>1e-6))continue
   const {nx,nz,level,w}=a,{shift,depth,shear}=shadow(a,projected,level)
   wind??=gusts(s,sky,s.time-memory-2,s.time)
   let cover=.95
   for(const [dx,mass] of landingLines(a,s.time,span,history,wind,line)){
     const out=(dx-shift)*(nx-.36*nz),along=(dx-shift)*(-nz-.36*nx)
     emit(a.x+w*nz+shift,level,a.z-w*nx-.36*shift,-nz,nx,2*w,out,depth,mass,shear,cover,SHADE,{seed:a.seed,along})
     cover=0
   }
 }
}

// The same span is available to the seats when the map is settled.
// A distant camera may omit a seam but cannot change where people sit.
export function canvas(q,level=0){
 if(q.awning==null||q.roofed||q.high<3.05||!(q.open>2.2)||q.over!=='fascia')return null
 const {X,Z,nx,nz,w,seed}=q
 const out=min(q.terrace?2.15:1.35,q.open*.32)
 const top=q.high-.6,low=max(2.34,top-(q.terrace?.49:.42))
 return {x:X+nx*(.12+out),z:Z+nz*(.12+out),nx,nz,w,out,top:top+level,low:low+level,level,seed}
}
function shadow(a,sky,height){
 const k=sky.drift/(sky.fall<0?.83:rainSpeed)
 const delta=k*(a.low-a.top),depth=max(.1,a.out+delta*(a.nx-.36*a.nz))
 return {shift:k*(a.low-height),depth,shear:delta*(-a.nz-.36*a.nx)/depth}
}
// Signed distance in shade coordinates at head height. Taper over a
// shoulder width so a seat at the edge still gets some rain.
export function coverAt(a,sky,x,y,z){
 if(!a||y>=a.low)return 0
 const {shift,depth,shear}=shadow(a,sky,y)
 const X=x-a.x-shift,Z=z-a.z+.36*shift
 const v=X*a.nx+Z*a.nz,u=Z*a.nx-X*a.nz-v*shear
 const d=min(-v,v+depth,a.w-Math.abs(u))
 return max(0,min(1,.5+d/.52))
}

// Separate outlets along the front roller. A parcel contains the
// integral of the flow since the previous release at that outlet.
// Arrival, drawing and sound all use this same absolute time.
const hz=9
function fraction(i){
 i=Math.imul(i^(i>>>16),0x7feb352d)
 i=Math.imul(i^(i>>>15),0x846ca68b)
 return ((i^(i>>>16))>>>0)/4294967296
}
export function parcels(a,history,from,to,emit){
 const n=Math.ceil(2*a.w/.42),width=2*a.w/n
 for(let i=0;i<n;i++){
   const seed=(a.seed^Math.imul(i+1,10237))>>>0
   const u=(i+.28+.44*fraction(seed)-n/2)*width
   const phase=fraction(seed^781325)
   const first=Math.floor(from*hz-phase)+1,last=Math.floor(to*hz-phase)
   if(first>last)continue
   let prev=released(a,history((first-1+phase)/hz))
   for(let j=first;j<=last;j++){
     const at=(j+phase)/hz
     const next=released(a,history(at)),mass=width*(next-prev)
     prev=next
     if(mass>1e-12)emit(at,mass,a.x-u*a.nz,a.z+u*a.nx,seed)
   }
 }
}
// Resolution of a draining outlet. The capillary length sets a scale
// for dividing a heavy release. It is not a hard limit on drop size.
const tension=.072,density=1000,nu=1e-6
const capillary=sqrt(tension/(density*gravity))
const unitMass=4*PI/3*density*capillary**3
// Midpoints of a linear distribution of masses. Their sum is n.
// The larger drops lead. Finer beads trail them. Spread their centres
// across the outlet, then subtract the mass centroid on all three axes.
const sections=Array.from({length:25},(_,n)=>{
 const points=[]
 let X=0,Y=0,Z=0
 for(let i=0;i<n;i++){
   const a=PI*(3-sqrt(5))*i,r=1.96*sqrt(i+.5)
   const x=r*cos(a),z=r*sin(a),y=(i+.5)/n,m=2*(1-y)
   X+=m*x;Y+=m*y;Z+=m*z
   points.push([x,z,y,Math.cbrt(m)])
 }
 return points.map(([x,z,y,k])=>[x-X/n,z-Z/n,y-Y/n,k])
})
// Small free oscillations, the l=2 mode. A larger drop has a longer
// period, a smaller one damps more quickly. The transverse
// radii below restore the full volume for every phase of the motion.
function mode(radius,age,shutter){
 const damp=5*nu/(radius*radius)
 const omega=sqrt(max(0,8*tension/(density*radius**3)-damp*damp))
 const angle=.5*omega*min(age,shutter)
 const blur=angle>.001?sin(angle)/angle:1
 return 1+.14*exp(-damp*age)*cos(omega*age)*blur
}
function beads(p,n,shutter,part){
 const {x,y,z,age,span,ux,seed,radius}=p
 const r=radius/Math.cbrt(n)
 const shade=.65+.3*fraction(seed)
 function emit(X,Y,Z,u,v,w,R){
   const shape=mode(R,age,shutter),side=R/sqrt(shape),axis=R*shape
   const h=hypot(u,w),speed=hypot(h,v)||1
   part([X,Y,Z,9,side,side,axis,h?w/h:0,h?u/h:1,shade,ice,-7,u,w,v/speed,h/speed])
 }
 const down=gravity*age
 if(n===1){emit(x,y,z,ux,down,-.36*ux,r);return}
 const a=2*PI*fraction(seed^Math.imul(p.index,2017)),c=cos(a),s=sin(a)
 const speed=(.86+.43*s)*r/span,spread=r+age*speed
 // A finite release occupies part of the outlet interval. A symmetric
 // displacement, zero at both ends of the flight, preserves its mean
 // height, fall speed and moment of arrival under a changing wind.
 const f=(age/span)**2,H=.5*gravity*span*span
 for(const [i,j,k,m] of sections[n]){
   const u=c*i-s*j,w=s*i+c*j,band=.085*(k+.075*(u-w))
   emit(x+spread*u,y+band*H*f*(1-f),z+spread*w,
     ux+speed*u,down*(1-band*(1-2*f)),-.36*ux+speed*w,m*r)
 }
}
export function drawDrips(s,sky,shades,scale,room,part){
 if(!(room>0&&shades?.length)||!recentWeather(s,sky))return
 const t=s.time,[x,y,z]=s.target,air=[],motion={ux:0}
 let history,wind
 for(const a of shades){
   if(air.length>=room)break
   const d=hypot(x-a.x,y-a.low,z-a.z)
   if(d>a.w+min(22,scale/44))continue
   history??=rainHistory(s,sky)
   const span=flight(a)
   if(runoff(a,history(t)).rate<1e-6&&runoff(a,history(t-span)).rate<1e-6)continue
   wind??=gusts(s,sky,t-2,t)
   parcels(a,history,t-span,t,(at,mass,X,Z,seed)=>{
     if(air.length>=room)return
     const age=t-at,dx=deflection(wind,t,age,motion)
     const px=X+dx,py=a.low-.5*gravity*age*age,pz=Z-.36*dx
     const radius=Math.cbrt(3*mass/(4*PI*density))
     const distance=hypot(px-x,py-y,pz-z)
     if(age<=0||py<=a.level||radius*scale<.24*distance)return
     const quantity=mass<=unitMass?1:Math.ceil(2*mass/unitMass)
     const size=radius*scale/max(.01,distance)
     air.push({x:px,y:py,z:pz,age,span,ux:motion.ux,seed,radius,quantity,size,index:Math.floor(at*hz)})
   })
 }
 // Reserve every visible parcel before spending any spare slots.
 // Resolve the largest projected beads first, even at the end of
 // the roller. The camera cannot change the runoff or impact times.
 let spare=room-air.length
 if(spare>0)air.sort((a,b)=>b.size-a.size)
 for(const p of air){
   const n=min(sections.length-1,p.quantity,spare+1,1+Math.floor(p.size*p.size))
   beads(p,n,s.shutter??0,part)
   spare-=n-1
 }
}
