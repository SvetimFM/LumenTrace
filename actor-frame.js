// A district has one cached set of moving leaves. All entrances (street,
// pane, survey and flower) ask for the same absolute moment. The opaque
// dependency key belongs with the geometry, never in the viewfinder.
import {impactHistory} from './water.js?v=a24778a34563'
import {trafficState} from './traffic-time.js?v=a24778a34563'
import {moving} from './streets.js?v=a24778a34563'
import {facing} from './actors.js?v=a24778a34563'
import {geometryKey} from './stage.js?v=a24778a34563'
import {madeKey} from './made.js?v=a24778a34563'

import {geometrySide} from './spatial.js?v=a24778a34563'
const entries=new WeakMap()
// eye: the scene whose camera looks at it, when that is known.
export function actorFrame(s,city,quick,params,eye=null,flat=false){
 // Cache only the cover actually installed in this packet. A worker
 // finishing at the same clock time can replace provisional leaves.
 const beds=[]
 if(params?.[1084])for(let i=0;2*i<=params[1090];i++){
   const j=372+8*i
   beds.push(params[j],params[j+2],params[j+3])
 }
 const d=s.inspect,state=trafficState(s)
 // A changed past can alter an onset or wake at the same instant.
 const key=JSON.stringify([s.journal,s.seed,s.worldSeed,s.continuum?.root,s.continuum?.path,s.setupId,s.key,s.ox,s.oz,s.date,s.hour,s.time,s.shutter,
   s.people,s.traffic,s.wildlife,s.startles,impactHistory(s),s.forecast,s.weatherStrength,s.rain,s.snow,s.weather,s.wind,s.past,s.record?.from,s.warmer,
   s.alt,s.neon,s.lens,s.sensor,s.target,s.distance,facing(s),d?.home?.target??d?.base?.eye,d?.ratio,d?.deep,d?.point,d?.site?.actor,d?.site?.cell,d?.site?.flight,s.observedSite?.flight,s.observedSite?.actor,s.riding,s.greeting,s.seatShifts,geometryKey(s),madeKey(s),city.made?.size,state.id,quick,flat,beds,quick&&eye&&eye!==s?facing(eye):!!(quick&&eye)])
 // As long as somebody has not got all of their clothes (actors.js) each picture makes more.
 const last=entries.get(city),same=last?.key===key&&city.population===last.population
 if(same&&!(quick&&city.waiting))return last
 const dynamic=moving(s,city,quick,geometrySide,state,beds,eye,flat,same)
 const result={key,dynamic,population:city.population}
 entries.set(city,result)
 return result
}
