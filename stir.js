// A directed splash rolls up into two compact, opposed vortices.
// Store the input in the water history, never a per-boat force or a
// mutable velocity grid. Any object in range can catch either side.
import {swirl,EDDY} from './eddies.js?v=a24778a34563'
import {currentAt,sectionAt,diversion} from './runoff.js?v=a24778a34563'
import {basinFloor,waterBase,waterChart,appendImpact,impactHistory} from './water.js?v=a24778a34563'
const {min,max,abs,hypot,exp,sqrt,PI}=Math
const duration=2.4
const smooth=t=>t*t*(3-2*t)
export const stroke=q=>q?.length===6
const directed=q=>stroke(q)||q?.length===7&&(q[4]!==0||q[5]!==0)

// For an oblique entry, bound the kinetic energy of the induced
// velocity field using the same normal impact scale as the spray.
// Integrating (omega r (1-r²/R²)² exp(-depth/R))² over the half
// space gives pi omega² R⁵ / 60. The energy of the superposition
// cannot exceed four times that of one cell. At most 12% goes
// here and 9% to ejected drops. There is no pair at normal entry.
function rollup(power,speed,width){
 const energy=.5*(power/.35)**2*.12*speed*speed/(speed*speed+9)
 return sqrt(30*energy/(1000*PI*width**3))
}

export function pushWater(s,x,z,vx,vz,power=.64){
 const speed=hypot(vx,vz)
 if(![x,z,vx,vz,power,s.time].every(Number.isFinite)||speed<=0||speed>8||power<.01||power>2||
    basinFloor(s,x,z)===null)return false
 const row=[x+(s.ox||0),z+(s.oz||0),s.time,power,vx,vz]
 appendImpact(s,row)
 return true
}

// Two equal radii and opposite circulations. Each smooth stream
// function vanishes at its rim, so their sum adds no channel discharge.
// The centre travels with the local flow plus a decaying downstream
// impulse. At a bank fit the pair inside the available channel width.
export function stirred(s,q,eye,each,rows=impactHistory(s,duration)){
 for(const row of rows){
   if(!directed(row))continue
   const [X,Z,time,power,vx,vz]=row,t=s.time-time
   const thrown=row.length===7
   // Water rolls up behind the ejecta lip, after the initial contact.
   const since=t-(thrown?.045:0)
   if(since<=0||t>=duration||!(power>0))continue
   const x=X-(s.ox||0),z=Z-(s.oz||0)
   if(eye&&(abs(x-eye[0])>72||abs(z-eye[2])>72))continue
   const speed=hypot(vx,vz)
   if(!(speed>0))continue
   const current=currentAt(q,x,z),ux=vx/speed,uz=vz/speed
   const width=thrown?.085+.113*sqrt(power):.32
   const base=thrown?rollup(power,speed,width):min(2.1,.45*speed)*min(1,power/.6)
   const decay=exp(-since/.91),travel=.31*base*(1-decay)
   const cz=z+t*(current?.vz??0)+travel*uz
   const a=current&&sectionAt(q,z),b=current&&sectionAt(q,cz)
   const cx=(a&&b?b.x+(x-a.x)*b.r/a.r:x)+travel*ux
   const space=b ? .52*(b.r-abs(cx-b.x)) : Infinity
   const radius=min(width+.078*since,space)
   if(radius<.02)continue
   const ramp=smooth(min(1,since/.12))*smooth(min(1,(duration-t)/.65))
   const gain=thrown?min(1,radius/.12,(width/radius)**1.5):min(1,radius/.24)
   const omega=base*decay*ramp*gain/radius
   const y=waterBase(s,cx,cz)
   for(const side of [-1,1]){
     const offset=.42*side*radius
     each({x:cx+uz*offset,y,z:cz-ux*offset,radius,omega:-side*omega,slope:omega*omega/9.81})
   }
 }
}

export function strokeContacts(s,emit){
 const rows=impactHistory(s,duration)
 if(!rows.some(directed))return
 stirred(s,waterChart(s)?.current,s.target,p=>{
   emit(p.x,p.y,p.z,0,0,0,0,p.radius,0,0,p.slope,EDDY,p)
 },rows)
}

export function strokeFlow(s,w,x,z,depth,radius){
 const rows=impactHistory(s,duration)
 if(!rows.some(directed))return
 const q=waterChart(s)?.current,site=q?.posts&&diversion(q,x,z)
 stirred(s,q,[x,0,z],p=>{
   if(abs(w.level-p.y)<.48)swirl(w,p,x,z,depth,radius,site)
 },rows)
}
