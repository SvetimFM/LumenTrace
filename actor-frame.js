// A district has one cached set of moving leaves. All entrances (street,
// pane, survey and flower) ask for the same absolute moment. The opaque
// dependency key belongs with the geometry, never in the viewfinder.
import {trafficState} from './traffic-time.js?v=5e3975753feb'
import {moving} from './streets.js?v=5e3975753feb'
import {geometryKey} from './stage.js?v=5e3975753feb'

import {geometrySide} from './spatial.js?v=5e3975753feb'
const entries=new WeakMap()
export function actorFrame(s,city,quick,params){
 // Cache only the cover actually installed in this packet. A worker
 // finishing at the same clock time can replace provisional leaves.
 const beds=[]
 if(params?.[1084])for(let i=0;2*i<=params[1090];i++){
   const j=372+8*i
   beds.push(params[j],params[j+2],params[j+3])
 }
 const d=s.inspect,state=trafficState(s)
 const key=JSON.stringify([s.seed,s.worldSeed,s.continuum?.root,s.continuum?.path,s.setupId,s.key,s.ox,s.oz,s.date,s.hour,s.time,s.shutter,
   s.people,s.traffic,s.wildlife,s.forecast,s.weatherStrength,s.rain,s.weather,s.wind,
   s.alt,s.lens,s.sensor,s.target,d?.ratio,d?.deep,d?.point,d?.site?.actor,d?.site?.cell,d?.site?.flight,s.observedSite?.flight,s.observedSite?.actor,geometryKey(s),state.id,quick,beds])
 const last=entries.get(city)
 if(last?.key===key&&city.population===last.population)return last
 const dynamic=moving(s,city,quick,geometrySide,state,beds)
 const result={key,dynamic,population:city.population}
 entries.set(city,result)
 return result
}
