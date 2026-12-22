import {street,buildCity,attach} from '../dist/streets.js'
import {seattle,universe,bindWorld,pier} from '../dist/continuum.js'
import {pierPoint} from '../dist/pier-site.js'
import {sunlight} from '../dist/mapdata.js'

// Real mapped patches with foreground blades, occlusion by the cafe,
// long grazing shadow paths, and wind during a finite exposure.
const shots={
 close:[-2.145,.24,-12.06,.155,.49,48,.35,11],
 ankle:[-1.267,.16,-8.823,-.557,.10,37,.8,8],
 bank:[-1.387,.81,-13.62,-.82,.32,32,2.5,11],
 plaza:[.31,1.55,-28.73,.83,.062,30,4.6,8],
 wind:[-3,.62,-18.91,-.78,.475,30,1.6,9],
 corolla:[-.403,1.339,.198,-.255,.603,62,.39,11]
}
export const meadowCases=Object.keys(shots)
export function meadowScene(map,id){
 const [u,y,v,turn,pitch,lens,focus,stop]=shots[id]
 attach('seattle',map)
 const scene=bindWorld(street('seattle','Seattle waterfront','2026-06-14',20.08),seattle(universe(8322)))
 Object.assign(scene,{target:pierPoint(scene,u,y,v),yaw:pier.heading+turn,pitch,lens,focus,stop,
   rain:.15,weather:.07,time:3.125,wind:id==='wind'?2.33:.38,shutter:id==='wind'?.083:scene.shutter})
 sunlight(scene)
 return scene
}
export function meadowSetup(map,id){
 const scene=meadowScene(map,id)
 const city=buildCity(scene)
 if(!city.stats.grass)throw Error('Incomplete meadow')
 return {scene,city}
}
