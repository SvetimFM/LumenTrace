import {streetLights} from './stage.js?v=85795f56c66f'
// A wet pane is local to its camera. The outer scene keeps the exact same
// map, material seed, solar direction, clock, props and actor acceleration
// structure as a normal district exposure. Only the cap index lives in the
// local-detail buffer. No light probe or image of the scene is baked here.
import {wetSurface} from './rain-glass.js?v=85795f56c66f'
import {pack} from './world.js?v=85795f56c66f'
import {buildCity,detailView,moving,places,street,attach} from './streets.js?v=85795f56c66f'
import {fields,frameField,generateField} from './field.js?v=85795f56c66f'
import {fieldDestination,takeMesh,geometryID} from './stream.js?v=85795f56c66f'
import {frameBasis,lensCentre} from './spatial.js?v=85795f56c66f'

export const windowFields=['quay','alpine','canyon','estuary']
export const hereWindow=3+windowFields.length
export function mountWindow(s,ground,city){
 const site=structuredClone({...ground,transit:undefined})
 s.paneSite=site
 s.lightField=hereWindow
 if(city?.key===site.key)remember(site,places.get(site.key),city)
 return s
}
const unused=new Float32Array(4)
let last,preset
function remember(ground,map,city){
 last={map,id:geometryID(ground),city}
}
// Use the district worker on cold opens. The synchronous path below also
// serves command-line renders, history and an already resident location.
export async function prepareWindow(s){
 const id=windowFields[s.lightField-3]
 if(!id)return
 const seed=s.worldSeed||fields.find(f=>f.id===id).seed
 if(!places.has([id,seed,0,0].join('/')))
   preset=await fieldDestination(id,seed,'2026-06-14')
}
function fieldOf(s){
 if(s.lightField===hereWindow)return s.paneSite
 const id=windowFields[s.lightField-3]
 const info=fields.find(f=>f.id===id)
 if(!info)throw RangeError('Unknown pane location')
 const seed=s.worldSeed||info.seed
 const key=[id,seed,0,0].join('/')
 if(preset?.key===key&&places.has(key))return preset
 if(!places.has(key))attach(key,generateField(id,seed))
 const site=frameField(street(key,info.name,'2026-06-14',info.hour,null,false),id)
 site.seed=seed
 return preset=site
}
export function windowFrame(s,quick,side){
 const base=fieldOf(s)
 const map=places.get(base.key)
 if(!map)throw Error('The district behind the pane is unavailable')
 const time=base.time+s.time
 const ground={...base,time,shutter:s.shutter}
 const view=detailView(ground,side)
 if(last?.map!==map||last.id!==geometryID(ground)||last.city.view.key!==view.key){
   const ready=takeMesh(ground)
   remember(ground,map,ready?.view.key===view.key?ready:buildCity(ground,view,map))
 }
 const key=[time,s.shutter,side,quick,ground.target,ground.people,ground.traffic,
   ground.forecast,ground.weatherStrength,ground.wind,ground.weather,ground.rain,ground.wildlife,ground.alt,ground.lens,ground.sensor,
   JSON.stringify(ground.objects)].join('/')
 if(last.key!==key){
   last.actors=moving(ground,last.city,quick,side)
   last.key=key
 }
 const params=streetLights(ground,pack(ground),last.city),lens=pack(s)
 params[1]=13
 params[11]=lens[11]
 params.set(lens.subarray(27,37),27)
 params.set(lens.subarray(43,48),43)
 params.set(lens.subarray(1080,1164),1080)
 params.set(lens.subarray(48,61),320)
 params[331]=0 // every live path samples the aperture
 // Fix the pane to the world 21 cm ahead of the original entrance pupil.
 // Orbit, macro focus and a change in extension must not move the district.
 const eye=lensCentre(base),[axis]=frameBasis(base)
 const anchor=eye.map((v,i)=>v+axis[i]*.21)
 params.set([1,...anchor,Math.cos(base.yaw),Math.sin(base.yaw),
    Math.cos(base.pitch),Math.sin(base.pitch),base.time],333)
 const geometry={source:last.city.static,detail:wetSurface(s),vertices:unused,window:base.name}
 return {geometry,dynamic:last.actors,params}
}
