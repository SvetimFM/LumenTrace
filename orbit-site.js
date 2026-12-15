// Rebuild the district on the orbital worker. Pass only map features and
// the small local recipe from the camera. Sky and ground use the same
// root, calendar, clock and user edits. Never sample the viewfinder.
import {attach,buildCity,detailView,moving,street} from './streets.js?v=0528f819f64b'
import {bindWorld} from './continuum.js?v=0528f819f64b'
import {sunlight} from './mapdata.js?v=0528f819f64b'
import {pack} from './world.js?v=0528f819f64b'
import {stageDefaults} from './stage.js?v=0528f819f64b'

export function siteScene(site,pose,w,h){
 const {key,map,world,edits,home}=site
 attach(key,map)
 const s=bindWorld(street(key,key,world.date,world.hour,Math.atan2(pose[27],pose[28]),false),world)
 s.seed=world.seed
 s.originCity=home?undefined:key
 if(home)Object.assign(s,{home,people:0,traffic:0,signs:0})
 if(edits){
   const {objects,ox,oz,fill,neon,traffic,people,signs,wildlife,power}=edits
   s.objects=objects.map(o=>({...o,x:o.x+(ox||0),z:o.z+(oz||0)}))
   for(const [k,v] of Object.entries({fill,neon,traffic,people,signs,wildlife,power}))
     if(Number.isFinite(v))s[k]=v
 }
 stageDefaults(s)
 const altitude=pose[15]*1000
 s.target=[pose[20]*1000,altitude,pose[21]*1000]
 s.pitch=Math.PI/2
 s.lens=36*pose[14]/Math.max(Math.max(w,h),1.5*Math.min(w,h))
 s.distance=0;s.focus=altitude;s.stop=8;s.shutter=1/250;s.optic=0
 sunlight(s)
 return s
}
export function loadDistrict(api,site,pose,w,h,last){
 if(!site)return null
 const s=siteScene(site,pose,w,h)
 // Bias towards reproducing the detail on the final approach. A single
 // worker owns one installed tree, even when the pin changes rapidly.
 const side=Math.max(1440,w,h),view=detailView(s,side)
 const key=JSON.stringify([site.key,s.seed,s.date,s.weather,view.key,site.home])
 const city=last?.key===key?last.city:buildCity(s,view,site.map)
 const dynamic=moving(s,city,false,side)
 if(city!==last?.city)new Float32Array(api.memory.buffer,api.blocks(),1440012).set(city.static)
 new Float32Array(api.memory.buffer,api.actors(),179204).set(dynamic)
 new Float32Array(api.memory.buffer,api.input(),1280).set(pack(s))
 api.setup()
 return {city,key}
}
