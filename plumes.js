import {sprayWind} from './jet-wind.js?v=a24778a34563'
import {jetKey,valveWord} from './nozzle.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {places} from './places.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {vapours} from './made-air.js?v=a24778a34563'
import {fires,fountains,nameOf,scaleOf,streetHeat,atSurface} from './street-heat.js?v=a24778a34563'
import {standsAt} from './pavement.js?v=a24778a34563'
import {rearOf,roadY,sweptAt} from './contact-field.js?v=a24778a34563'
import {mouthOnFoot} from './actors.js?v=a24778a34563'
import {frontsAt} from './awning.js?v=a24778a34563'
import {poseOf} from './made.js?v=a24778a34563'
// Steam out of the street, breath in the cold, and the smoke, fires and fountains that
// somebody has put there. Each is one record of eight words, and both kernels know its
// shape at any moment (plumes in optics/street.h). Most use foot, height, width,
// thickness, kind, key. Breath carries centre, half axes, depth, kind and yaw.
export const STEAM=0,SMOKE=1,FIRE=2,BREATH=3,JET=4
export const PLUMES=10,plumeAt=2216
const {min,max,hypot,sin,abs,floor}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Manholes in the lanes, some of them over a leaking pipe. New York heats its houses with
// steam since 1882, so there it rises all year. Elsewhere warm sewers show in the frost.
const lids=new WeakMap()
function lidsOf(map,seed){
 let list=lids.get(map)
 if(list)return list
 list=[]
 for(const [n,[w,p,,bridge]] of (map.roads??[]).entries()){
   if(w<5||bridge)continue
   let left=35
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=hypot(dx,dz)
     for(;left<l;left+=70){
       const luck=lotSeed(seed,n,i,floor(left))/2**32,side=w*(luck*7%1<.5?-.2:.2)
       list.push({x:x+(dx*left-dz*side)/l,z:z+(dz*left+dx*side)/l,luck})
     }
     left-=l
   }
 }
 lids.set(map,list)
 return list
}
// What is made (dist/made.js) and lives in the air, by the rows of dist/made-air.js.
const own={
 fire([x,y,z],r,k,source){
   const f=fires[nameOf(r)]??fires.campfire,q=f.k*k,foot=y+f.high*k
   const {power=1,vapour=0,dx=0,dz=0,mistX=0,mistZ=0,light=f.light*k*k}=source??{},length=Math.cbrt(power),h=q*length
   // An optically thin flame radiates in proportion to area times
   // optical depth. Both lengths and the emitting column contract as
   // the cube root of the available power. Calibrate at the campfire.
   const opacity=min(2,.19*light/fires.campfire.light*(fires.campfire.k/q)**2)*length
   const out=[]
   if(power>.0001)out.push([x+dx,foot,z+dz,1.1*h,.75*h,opacity,FIRE],[x+dx,foot+.9*h,z+dz,5*h,.4*q,.35*power,SMOKE])
   if(vapour>.025)out.push([x+mistX,foot,z+mistZ,2.2*q,.52*q,.9*vapour,STEAM])
   return out
 },
 smoke([x,y,z],r,k){const f=vapours[r.what]??vapours['smoke:plume'];return [[x,y,z,f.rise*k,f.wide*k,f.thick,SMOKE]]},
 steam([x,y,z],r,k){const f=vapours[r.what]??vapours['steam:vent'];return [[x,y,z,f.rise*k,f.wide*k,f.thick,STEAM]]}
}
// Each small parcel leaves with the walker's velocity plus the flow
// out of the mouth. As it entrains air, the *difference* from the
// local wind decays exponentially. A step in wind starts contributing
// at the later of its own time and the time of emission.
const tau=.245,travel=t=>-tau*Math.expm1(-t/tau)
function drift(tape,t,age){
 let w=0
 for(let i=tape.length-1;i>=0;i--){
   const {at,speed}=tape[i],dt=min(age,t-at)
   if(dt>=age||!i)return w+speed*(age-travel(age))
   if(dt>0)w+=(speed-tape[i-1].speed)*(dt-travel(dt))
 }
 return w
}
// Combine successive emissions into one ellipsoid in world space.
// Keep the mass and centroid, and match the axial and mean transverse
// variances. A ball of density (1-r²)² has variance 1/9 per axis.
// The flow speed, rise, extinction area and mixing rates are estimates.
const duration=1.22,lifetime=1.46
export function exhalation(t,elapsed,sky,tape,a,m){
 let mass=0,x=0,y=0,z=0,xx=0,xz=0,zz=0,yy=0
 const n=16
 for(let j=0;j<n;j++){
   const phase=(j+.5)/n,age=elapsed-duration*phase
   if(age<=0||age>=lifetime)continue
   const b=travel(age),e=age-b,w=.38*drift(tape,t,age)
   const u=1.57*m.dx*b+w-(a.vx??0)*e
   const v=1.57*m.dz*b-.36*w-(a.vz??0)*e
   const h=(1.57*m.dy-.28)*b+.31*e
   const r=.028+.24*b+.106*age+.046*abs(w),spread=r*r/9
   const dm=2/n*sin(Math.PI*phase)**2*smooth(0,.155,age)*(1-smooth(.24,lifetime,age))
   mass+=dm;x+=dm*u;z+=dm*v;y+=dm*h
   xx+=dm*(u*u+spread);xz+=dm*u*v;zz+=dm*(v*v+spread);yy+=dm*(h*h+spread)
 }
 if(!mass)return [m.x,m.y,m.z,.03,.03,0,BREATH,0]
 x/=mass;y/=mass;z/=mass
 xx=xx/mass-x*x;zz=zz/mass-z*z;xz=xz/mass-x*z;yy=yy/mass-y*y
 const gap=hypot(xx-zz,2*xz),axis=.5*Math.atan2(2*xz,zz-xx)
 const length=3*Math.sqrt((xx+zz+gap)*.5),width=3*Math.sqrt((xx+zz-gap+2*yy)*.25)
 // Central optical depth down the long axis. Integrating across
 // the footprint returns the same extinction area for any view.
 const area=.00079*mass*smooth(0,12,8-sky.temp)*(.42+.58*sky.humid)
 return [m.x+x,m.y+y,m.z+z,length,width,3.5*area/(Math.PI*width*width),BREATH,axis]
}
export function plumesOf(s,city,packet,packed=false){
 const out=[],q=conditions(s),[X,,Z]=s.target,map=places.get(s.key)
 const field=streetHeat(s)
 const push=(row,key)=>out.push({row:[...row,key],far:hypot(row[0]-X,row[2]-Z)})
 for(const m of s.made??[]){
   const make=own[m.what?.split(':')[0]]
   if(!make)continue
   const {x,y,z}=poseOf(m,s.time)
   for(const row of make([x,y,z],m,scaleOf(m),field.byRecord.get(m)))push(row,m.id*7.31%64)
 }
 // Closing or redirecting cannot remove water already in flight.
 // The visible crest is useful to callers. The kernel gets the full
 // pressure head and both endpoints of the emitted interval.
 for(const p of field.air){
   if(!(p.old>p.young))continue
   const r=p.r,f=fountains[nameOf(r)]??fountains.basin
   const t=max(p.young,min(.5*p.flight,p.old))/p.flight
   const head=f.rise*scaleOf(r),height=head*4*t*(1-t)
   // A sub-bin interval has no depth in either kernel. Do not let it
   // displace a visible plume at the packet limit.
   const word=valveWord(p)
   if(word%4096===(word>>12))continue
   const amount=packed?word:f===fountains.jet?.42:1
   // A crossing of the wind history splits the parabola. Its
   // integer kind stays JET. The fraction encodes an earlier wind.
   const kind=packed&&p.wind!==sprayWind(q.breeze)?JET+.25+.125*p.wind:JET
   push([p.x,p.y,p.z,packed?head:height,f.wide*scaleOf(r),amount,kind],jetKey(r))
 }
 const steaming=s.key==='nyc'?.3:q.temp<3?.12:0
 if(map&&!s.overlook&&steaming)for(const {x,z,luck} of lidsOf(map,s.seed))if(luck<steaming&&hypot(x-X,z-Z)<95){
   push([x,city?.floor?standsAt(map.ground,city.floor,x,z):0,z,3.6,.42,(q.fall>0?.8:1.1)*(q.temp>20?.6:1),STEAM],luck*640%64)
 }
 if(q.temp<8)for(const a of city?.population??[])if(!a.car&&!a.pet&&!a.route?.pet&&!a.spot?.room&&hypot(a.x-X,a.z-Z)<11){
   const period=3.31+1.14*(a.seed*31%1),beat=s.time/period+a.seed
   const elapsed=period*(beat-floor(beat))
   if(!packed||elapsed<duration+lifetime)out.push({a,elapsed,far:hypot(a.x-X,a.z-Z)})
 }
 // Tyres throw up what lies on the street: hardly at a walking pace, much more when a car hurries.
 const wet=q.lying>.01?0:smooth(.25,.8,q.film)
 if(wet||q.lying>.01||field.all.length)for(const a of city?.population??[]){
   const v=a.car?hypot(a.vx??0,a.vz??0):0
   if(!(v>4)||hypot(a.x-X,a.z-Z)>55)continue
   const rear=rearOf(a)
   if(!rear)continue
   const d=a.vx/v,c=a.vz/v,y=roadY(a),size=min(1.35,rear.half/.1)
   for(let w=-rear.out;w<=rear.out;w+=rear.out?2*rear.out:1){
     const x=a.x+rear.at*d+w*c,z=a.z+rear.at*c-w*d
     const here=field.all.length?atSurface(s,x,y,z,q):null
     const depth=here?.snow??q.lying
     if(depth>.01){
       // A tyre throws loose powder just behind the contact. A second
       // car in the rut has less to throw, even after the film refills.
       const loose=1-.88*sweptAt(packet,x,y,z,a.seed,true)
       const mass=size*loose*smooth(.01,.075,depth)*smooth(4,13,v)
       if(mass>.06){
         const back=max(.16,.5*rear.length+rear.at)+.049*v
         push([x-back*d,y+.035,z-back*c,.12+.36*mass,.12+.21*size,.44*mass,STEAM],(a.seed*64+3*w)%64)
       }
       continue
     }
     const film=here?smooth(.25,.8,here.wet):wet
     const much=film*smooth(4,14,v)*size
     if(much<=.05)continue
     const volume=much*(1-.86*sweptAt(packet,x,y,z,a.seed))
     const back=max(.16,.5*rear.length+rear.at)+.036*v
     push([x-back*d,y+.055,z-back*c,.19+.48*volume,.13+.23*size,.7*volume,STEAM],(a.seed*64+3*w)%64)
   }
 }
 let tape
 const list=[]
 for(const {row,a,elapsed} of out.sort((a,b)=>a.far-b.far)){
   // Only solve a face when its breath could be in this packet.
   const p=row??exhalation(s.time,elapsed,q,tape??=frontsAt(s,q),a,
     mouthOnFoot(s,a.spot||a.walk?a:{speed:0,...a},q))
   if(p.every(Number.isFinite)&&(!packed||!a||p[5]>0))list.push(p)
   if(list.length===PLUMES)break
 }
 return list
}
export function packPlumes(a,s,city,keepContacts=false){
 const list=s.type===6?plumesOf(s,city,keepContacts?a:null,true):[],wind=sprayWind(conditions(s).breeze)
 a.fill(0,plumeAt-6,plumeAt-4)
 a.fill(0,plumeAt-1,plumeAt+8*PLUMES)
 if(!keepContacts)a.fill(0,plumeAt-4,plumeAt-1)
 if(!list.length)return
 a.set([wind,-.36*wind],plumeAt-6);a[plumeAt-1]=list.length
 a.set(list.flat(),plumeAt)
}
