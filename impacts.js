import {cloth} from './drape.js?v=a24778a34563'
import {hasFreeSurface,appendImpact} from './water.js?v=a24778a34563'
import {columnAt} from './water-column.js?v=a24778a34563'
import {driftAt} from './drift-waves.js?v=a24778a34563'
import {wakeField} from './wakes.js?v=a24778a34563'
import {swimmingAt} from './animals.js?v=a24778a34563'
// Input hits come from the same optical query used by autofocus, inspection
// and film. A rolling district stores the absolute east/north coordinates,
// exactly once. Its impact centres survive origin shifts and cache eviction.
export function liquidHit(s,hit){
 return !!hit&&hit[0]!==-2&&hasFreeSurface(s)&&
    (s.type<6?hit[0]===-1:hit[5]===4)&&Number.isFinite(hit[2]+hit[4])
}
export function waterReading(s,hit,city){
 if(!liquidHit(s,hit))return null
 const x=hit[2],z=hit[4],w=columnAt(s,x,z)
 if(s.type===6){
   const box=[x,w.level,z,x,w.level,z]
   if(city?.population?.length)wakeField(city.population,s.time,box,0)?.(w,x,z,s.time)
   swimmingAt(s,city,box)?.(w,x,z,s.time)
   driftAt(s,w,x,z)
 }
 const length=Math.hypot(w.dx,1,w.dz)
 return {model:'linear gravity-capillary waves',depth:w.depth,displacement:w.height-w.level,
   verticalSpeed:w.vy,normal:[-w.dx/length,1/length,-w.dz/length],
   ...(s.type===6?{current:[w.vx,w.vz]}:{})}
}
export function splashAt(s,hit,strength=1){
 if(!liquidHit(s,hit))throw Error('Aim at the surface of the water.')
 if(!(strength>0&&strength<=2))throw RangeError('Choose an impact strength up to 2.')
 if(s.type===10){
   cloth(s).splash(s,hit[2],hit[4],strength)
   return
 }
 const q=[hit[2]+(s.ox||0),hit[4]+(s.oz||0),s.time,strength]
 // Older events remain in the world edit journal for backward seeks.
 appendImpact(s,q)
}
