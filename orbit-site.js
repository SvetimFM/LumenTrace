import {districtEye,nadir} from './spatial.js?v=85795f56c66f'
// Rebuild the district on the orbital worker. Pass only map features and
// the small local recipe from the camera. Sky and ground use the same
// root, calendar, clock and user edits. Never sample the viewfinder.
import {attach,buildCity,detailView,street} from './streets.js?v=85795f56c66f'
import {bindWorld} from './continuum.js?v=85795f56c66f'
import {sunlight} from './mapdata.js?v=85795f56c66f'
import {filmScale} from './world.js?v=85795f56c66f'
import {sceneFrame} from './scene-frame.js?v=85795f56c66f'
import {stageDefaults} from './stage.js?v=85795f56c66f'

function baseScene(site,pose){
 const {key,map,world,edits,home}=site
 attach(key,map)
 const s=bindWorld(street(key,key,world.date,world.hour,Math.atan2(pose[27],pose[28]),false),world)
 s.seed=world.seed
 if(key==='terrain'){
   s.privatePin=true;s.relief=!!map.relief
   s.ox=map.ox||0;s.oz=map.oz||0
 }else s.originCity=key
 if(home)Object.assign(s,{home,people:0,traffic:0,signs:0})
 if(edits){
   const {objects,ox,oz,fill,neon,traffic,people,signs,wildlife,power}=edits
   s.objects=objects.map(o=>({...o,x:o.x+(ox||0),z:o.z+(oz||0)}))
   for(const [k,v] of Object.entries({fill,neon,traffic,people,signs,wildlife,power}))
     if(Number.isFinite(v))s[k]=v
 }
 stageDefaults(s)
 sunlight(s)
 return s
}
export function siteScene(site,pose,w,h,base=baseScene(site,pose)){
 // Start fresh for the camera and traffic solver. Navigation should not
 // carry transit history into a capture or rescan roads for each pose.
 const s={...base}
 s.target=districtEye([pose[20],pose[21]],pose[15])
 // City presets may overwrite the default street heading.
 s.yaw=Math.atan2(pose[27],pose[28]);s.pitch=nadir
 s.lens=pose[14]/filmScale({sensor:s.sensor,lens:1},w,h)
 s.distance=0;s.focus=s.target[1];s.stop=8;s.shutter=1/250;s.optic=0
 return s
}
export function loadDistrict(api,site,pose,w,h,last,motion=false){
 if(!site)return null
 const sameMap=last?.site.map===site.map
 const signature=JSON.stringify([site.key,site.world,site.home,site.edits])
 const base=sameMap&&signature===last.signature?last.base:baseScene(site,pose)
 const s=siteScene(site,pose,w,h,base)
 // Bias towards reproducing the detail on the final approach. Only
 // the film coordinator builds the tree, even during rapid pin changes.
 const side=Math.max(1440,w,h)
 // An installed map covers the whole district. Keep that LOD during a
 // drag instead of rebuilding for each 32 m altitude cell. At rest and
 // on capture select the detail cell at the actual final camera pose.
 const view=motion&&sameMap?last.city.view:detailView(s,side)
 const key=JSON.stringify([site.key,s.seed,s.date,s.weather,s.signs,view.key,site.home])
 const city=sameMap&&last.key===key?last.city:buildCity(s,view,site.map)
 const {geometry,dynamic,params}=sceneFrame(s,{city,side,aspect:w/h,bounces:3})
 // Orbital views stop at 350 m. The close-up planting buffers share
 // storage with the atlas and can only be installed after handoff.
 if(geometry.detail)throw RangeError('Plant detail requires the ground camera')
 if(city!==last?.city)new Float32Array(api.memory.buffer,api.blocks(),1440012).set(geometry)
 new Float32Array(api.memory.buffer,api.actors(),179204).set(dynamic)
 new Float32Array(api.memory.buffer,api.input(),1280).set(params)
 api.setup()
 return {city,key,site,base,signature,dynamic,params}
}
