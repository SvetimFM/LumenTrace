// A thin ejecta sheet from a rigid water entry. Time is measured from
// impact. The same trajectories supply both the visible ligaments and
// the impulses where their water returns. Rewinding needs no particles.
import {launchMap,eject,g,breakup,drawCurtain,airShare} from './splash-sheet.js?v=a24778a34563'
import {legendre} from './quadrature.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {basinFloor,waterChart,waterBase,ringCount,impactHistory} from './water.js?v=a24778a34563'
import {propagate} from './wakes.js?v=a24778a34563'
import {WAKE} from './tyre-tracks.js?v=a24778a34563'
const {hypot,sqrt,cbrt,min,max,PI,exp,abs}=Math
const froth=200+substanceId('ice'),rho=1000
const samples=192,sectors=8,returnShare=.24
const airFilm=.01,surfaceTension=.072
const cache=new Map(),landings=new WeakMap()

// Angle and release time play different roles. At a fixed angle both
// the launch velocity and the time aloft are affine in f. Integrate
// that dimension exactly, before sampling anything for the camera.
const flow=k=>.28/(k+1)+.72/(k+2)
const fall=k=>flow(k)-2*.58*flow(k+1)+.58**2*flow(k+2)
const m0=flow(0),m1=flow(1),m2=flow(2)
const t0=fall(0),t1=fall(1),t2=fall(2),t3=fall(3),t4=fall(4)
const speed2=(u,v)=>u*u*m0+2*u*v*m1+v*v*m2
const second=(x,y,z)=>x*x*t0+2*x*y*t1+(2*x*z+y*y)*t2+2*y*z*t3+z*z*t4
const azimuths=legendre(24)
export function discharge(map,angles=azimuths){
 const first={},last={},bins=[]
 let work=0,shares=0
 for(let i=0;i<sectors;i++){
   const b={x:0,z:0,t:0,rr:0,e:0}
   for(const [angle,w] of angles){
     const a=(i+angle)*(2*PI/sectors)
     const q=eject(map,a,0,first),r=eject(map,a,1,last)
     const du=r.u-q.u,dw=r.w-q.w,dt=r.flight-q.flight
     const share=w/sectors*q.weight/.28,normal=q.lift*q.lift
     work+=.5*share*(speed2(q.u,du)+speed2(q.w,dw)+normal*t0)
     shares+=share*m0
     // Return energy, first moments in time and position, and the
     // second spatial moment. Each landing coordinate is quadratic.
     const e=.5*share*normal
     const x=q.x+q.u*q.flight,u=r.x-q.x+du*q.flight+q.u*dt,v=du*dt
     const z=q.z+q.w*q.flight,l=r.z-q.z+dw*q.flight+q.w*dt,h=dw*dt
     b.e+=e*t0
     b.t+=e*((q.delay+q.flight)*t0+(r.delay-q.delay+dt)*t1)
     b.x+=e*(x*t0+u*t1+v*t2)
     b.z+=e*(z*t0+l*t1+h*t2)
     b.rr+=e*(second(x,u,v)+second(z,l,h))
   }
   bins.push(b)
 }
 return {work,shares,bins}
}

// A finite picture samples the same launch flux. Independent of
// frame rate and camera distance, only needed when the eye is near.
function visiblePackets(map){
 const drops=[]
 let share=0
 for(let j=0;j<samples;j++){
   // A tent transform of a second lattice coordinate avoids a row
   // of twins and keeps both coordinates stratified at a distance.
   const k=(53*j+21)%samples,a=2*PI*(k+.5)/samples
   const p=eject(map,a,abs(1-2*((73*k)%samples+.5)/samples))
   p.split=breakup(map,a)
   share+=p.weight;drops.push(p)
 }
 for(const p of drops)p.radius=cbrt(.75*map.volume*p.weight/(PI*share))
 return drops
}

export function sprayOf(began,power,vx,vz,id){
 const key=[began,power,vx,vz,id].join(',')
 const q=cache.get(key)
 if(q)return q
 const map=launchMap(began,power,vx,vz,id),{size}=map
 // Only the normal kinetic energy drives splash in this model. Falling
 // writes .35 sqrt(m) times the closing speed, capped for large impacts.
 const energy=.5*(power/.35)**2
 const {bins,work,shares}=discharge(map)
 const mass=airShare*energy/work
 map.volume=mass*shares/rho
 const waves=bins.map(b=>{
   const x=b.x/b.e,z=b.z/b.e,t=b.t/b.e
   const r=min(.24,max(.038,.61*sqrt(max(0,b.rr/b.e-x*x-z*z))))
   // Equivalent initial height over a circular patch. The same signed
   // wave kernel as the vessel wakes accounts for subsequent spreading.
   const returning=returnShare*mass*b.e
   const height=sqrt(returning/(rho*g*PI*r*r))
   const k=2.4/r
   // An upper bound on projected bubble area. A sphere needs
   // four times the area of its disk. Dedicate one percent of the
   // returning vertical kinetic energy to that new air interface.
   const air=airFilm*mass*b.e/(4*surfaceTension)
   return {x,z,t,r,k,speed:.5*sqrt(9.81/k),force:height/(.067*r),sign:1,air}
 })
 let packets
 const sheet={power,vx,vz,id,size,waves,map,get drops(){return packets??=visiblePackets(map)}}
 // Reserve a complete burst plus the next tick. Otherwise one
 // arriving impact can evict the sheet needed on every subsequent
 // point query, even when the scene has not changed.
 if(cache.size>=2*ringCount)cache.delete(cache.keys().next().value)
 cache.set(key,sheet)
 return sheet
}

// Keep the eight return patches local to the event and its basin. A
// change of origin or season must also move or retire a stranded patch.
export const returnSpan=1.8
const duration=returnSpan
function land(s,impact){
 const [X,Z,began,power,vx,vz,id=0]=impact
 const x=X-(s.ox||0),z=Z-(s.oz||0),chart=waterChart(s)
 const old=landings.get(impact)
 if(old&&old.x===x&&old.z===z&&old.chart===chart&&old.began===began&&
    old.sheet.power===min(2,power)&&old.sheet.vx===vx&&old.sheet.vz===vz&&old.sheet.id===id)return old.patches
 const sheet=sprayOf(began,min(2,power),vx,vz,id)
 const patches=[]
 for(const q of sheet.waves){
   const a=x+q.x,b=z+q.z
   if(basinFloor(s,a,b)===null)continue
   const y=waterBase(s,a,b)
   const inlet=chart?.current
   const carried=y===.004&&inlet?.outlet!=null&&inlet.outlet-inlet.start>=7&&inlet.depth>0&&inlet.flux>0
   patches.push({...q,x:a,y,z:b,landed:began+q.t,air:carried?q.air:0})
 }
 landings.set(impact,{x,z,chart,began,sheet,patches})
 return patches
}

// The projected image and floating bodies read the same returning water.
// A drawing budget only thins the visible spray.
export function returnPatches(s,each,x,z){
 if(s.type!==6||!s.ripples?.length)return
 for(const impact of impactHistory(s,duration+1.6)){
   const age=s.time-impact[2]
   if(impact.length<6||!(impact[3]>0)||age<=0||age>duration+1.6)continue
   if(x!=null&&(abs(impact[0]-(s.ox||0)-x)>7||abs(impact[1]-(s.oz||0)-z)>7))continue
   for(const p of land(s,impact)){
     const t=age-p.t
     if(t<=0||t>=duration)continue
     const a=min(1,(duration-t)/.5),fade=exp(-1.22*t),weight=fade*a*a*(3-2*a)
     each(p,t,weight,-1.22*weight-12*fade*a*(1-a))
   }
 }
}
export function returnsAt(s,out,x,z,radius,depth,emit){
 if(emit){
   returnPatches(s,(p,t,weight)=>{
     if((x-p.x)**2+(z-p.z)**2<=70*70)emit(p.x,p.y,p.z,0,1,0,1,p.r,t,p.air?-1:0,p.force*weight,WAKE,p)
   })
 }else{
   returnPatches(s,(p,t,weight,rate)=>propagate(p,out,x,z,t,radius,depth,0,0,weight,rate),x,z)
 }
}

export function drawSpray(s,sources,scale,room,part,facets=0){
 const [cx,cy,cz]=s.target
 for(let i=sources.length-1;i>=0&&room>0;i--){
   const {source:p,began,loud}=sources[i],age=s.time-began
   if(!p.splash||p.body==null||age<=0||age>1.6)continue
   const ppm=scale/max(.1,hypot(cx-p.x,cy-p.y,cz-p.z)),px=ppm*sqrt(loud)
   if(px<7)continue
   const {drops,map}=sprayOf(began,loud,p.vx,p.vz,p.body)
   const used=drawCurtain(map,p,age,px,facets,part,froth)
   facets-=used
   const count=min(samples,Math.ceil(px*2.25))
   for(let j=0;j<count&&room>0;j++){
     const {u,w,x,z,lift,delay,flight,radius,f,split}=drops[j],t=age-delay
     if(t<=0||t>=flight)continue
     const y=t*(lift-.5*g*t),vy=lift-g*t
     // Each packet represents a ligament that breaks into many drops.
     // Resolve a glistening core up close. Below a pixel per fragment
     // merge their projected areas, without changing any return mass.
     const horizontal=hypot(u,w)||1e-8,v=hypot(horizontal,vy)
     const fragments=1+(5+34*f)*(1-exp(-18*t)),a=radius/cbrt(fragments)
     const r=a*min(sqrt(fragments),1+.77/max(.1,ppm*a))*min(1,y*160)
     const stretch=1+.65*v*exp(-11*t)
     const open=used?min(1,max(0,.5+4*(t/split-.86))):1
     const bead=r*open/sqrt(stretch),length=r*open*stretch
     if(bead*ppm<.18)continue
     part([p.x+x+u*t,p.y+y,p.z+z+w*t,9,bead,bead,length,w/horizontal,u/horizontal,
       .37+.56*f,froth,-7,u,w,-vy/v,horizontal/v])
     room--
   }
 }
}
