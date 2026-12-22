import {cloth} from './drape.js?v=2dd5bd0e76d4'
import {hasFreeSurface,waterAt,waterBase,waterImpacts} from './water.js?v=2dd5bd0e76d4'
// Input hits come from the same optical query used by autofocus, inspection
// and film. A rolling district stores the absolute east/north coordinates,
// exactly once. Its impact centres survive origin shifts and cache eviction.
export function liquidHit(s,hit){
 return !!hit&&hit[0]!==-2&&hasFreeSurface(s)&&
    (s.type<6?hit[0]===-1:hit[5]===4)&&Number.isFinite(hit[2]+hit[4])
}
export function waterReading(s,hit){
 if(!liquidHit(s,hit))return null
 const x=hit[2],z=hit[4]
 const {height,depth,speed,normal}=waterAt(s,x,z)
 return {model:'linear gravity-capillary waves',depth,displacement:height-waterBase(s,x,z),
   verticalSpeed:speed,normal}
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
 s.ripples=[...waterImpacts(s).filter(r=>r[2]<=s.time).slice(-7),q]
 delete s.ripple
}
