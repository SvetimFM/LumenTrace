// A district has one cached set of moving leaves. All entrances (street,
// pane, survey and flower) ask for the same absolute moment. The opaque
// dependency key belongs with the geometry, never in the viewfinder.
import {trafficState} from './traffic-time.js?v=1f299a82ae99'
import {moving} from './streets.js?v=1f299a82ae99'
import {facing} from './actors.js?v=1f299a82ae99'
import {geometryKey} from './stage.js?v=1f299a82ae99'
import {madeKey} from './made.js?v=1f299a82ae99'

import {geometrySide} from './spatial.js?v=1f299a82ae99'
const entries=new WeakMap()
// eye: the scene whose camera looks at it, when that is known.
export function actorFrame(s,city,quick,params,eye=null){
 // Cache only the cover actually installed in this packet. A worker
 // finishing at the same clock time can replace provisional leaves.
 const beds=[]
 if(params?.[1084])for(let i=0;2*i<=params[1090];i++){
   const j=372+8*i
   beds.push(params[j],params[j+2],params[j+3])
 }
 const d=s.inspect,state=trafficState(s)
 const key=JSON.stringify([s.seed,s.worldSeed,s.continuum?.root,s.continuum?.path,s.setupId,s.key,s.ox,s.oz,s.date,s.hour,s.time,s.shutter,
   s.people,s.traffic,s.wildlife,s.startles,s.forecast,s.weatherStrength,s.rain,s.weather,s.wind,s.past,s.record?.from,s.warmer,
   s.alt,s.lens,s.sensor,s.target,d?.ratio,d?.deep,d?.point,d?.site?.actor,d?.site?.cell,d?.site?.flight,s.observedSite?.flight,s.observedSite?.actor,s.riding,geometryKey(s),madeKey(s),city.made?.size,state.id,quick,beds,quick&&eye&&facing(eye)])
 // As long as somebody has not got all of their clothes (actors.js) each picture makes more.
 const last=entries.get(city)
 if(last?.key===key&&city.population===last.population&&!(quick&&city.waiting))return last
 const dynamic=moving(s,city,quick,geometrySide,state,beds,eye)
 const result={key,dynamic,population:city.population}
 entries.set(city,result)
 return result
}
