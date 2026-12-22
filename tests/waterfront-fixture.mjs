import {object} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {waterfront,nearbyHabitat} from '../dist/seasons.js'
import {universe,seattle,bindWorld,pier} from '../dist/continuum.js'
import {resolveBed,attachSite} from '../dist/light-field.js'
import {sunlight} from '../dist/mapdata.js'
import {toDistrict} from '../dist/spatial.js'
import {pollinatorPose} from '../dist/garden.js'
import {subjectBase} from '../dist/subjects.js'
export function composeWaterfront(map,{seed=8322,time=0,focus=.24,lens=200}={}){
 attach('seattle',map)
 const w=seattle(universe(seed,{time})),g=bindWorld(street('seattle','Seattle waterfront'),w)
 Object.assign(g,waterfront(g,'flower'),{seed:w.seed,time})
 sunlight(g)
 const city=buildCity(g),patch=nearbyHabitat(g,city,9)
 const frame={anchor:patch.anchor,heading:patch.heading??pier.heading}
 const {anchor:[x,y,z],heading}=frame
 Object.assign(g,{target:[x-Math.sin(heading)*focus,y,z-Math.cos(heading)*focus],
   yaw:heading,pitch:0,optic:0,stop:16,focus,distance:0,shutter:1/250,lens})
 const study=structuredClone(resolveBed(g,city,1440).study)
 const at=pollinatorPose(subjectBase(study),study.blooms.points,time)
 const eye=[at[0],at[1],at[2]-focus]
 g.target=toDistrict(eye,frame)
 Object.assign(study,{target:eye,yaw:0,pitch:0,optic:0,lens,focus,stop:g.stop,shutter:g.shutter,distance:0})
 attachSite(study,g,patch,city)
 return {g,study,city,patch,frame}
}

// A small street lamp above and to the left of the frame illuminates
// the same petals as the photographic rig, under the same visibility test.
export function plantLamp({study,frame,city},energy){
 const scene=structuredClone(study)
 const p=toDistrict([-.16,.19,-.17],frame)
 const ground=scene.surround.ground
 ground.objects=[{...object(...p,.028),material:'Light',energy,gel:1}]
 return {scene,city}
}
