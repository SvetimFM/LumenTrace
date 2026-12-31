import {ready} from './made.js?v=a24778a34563'
import {takePlant} from './subjects.js?v=a24778a34563'
import {overlooks} from './overlooks.js?v=a24778a34563'
import {extract} from './live-map.js?v=a24778a34563'
import {complete} from './facts.js?v=a24778a34563'
import {reliefAt} from './relief.js?v=a24778a34563'
import {generateField} from './field.js?v=a24778a34563'
import {prepareLand} from './earth-ground.js?v=a24778a34563'
import {mappedBiome,generatedTile} from './pin-terrain.js?v=a24778a34563'
import {settleVillages} from './villages.js?v=a24778a34563'
import {nativeTrees} from './native-trees.js?v=a24778a34563'
import {geometryID,prepareDistrict,trafficAhead} from './streets.js?v=a24778a34563'
import {settleShops} from './shops.js?v=a24778a34563'
import {whatStands,placeSummary} from './gazetteer.js?v=a24778a34563'
import {mapFor} from './years.js?v=a24778a34563'
import {fetchFamous} from './famous.js?v=a24778a34563'

// A pickup in the stairwell can belong to a landing on a different
// floor. The doors are map-wide, but only rooms built for a particular
// view have their fittings and upper-floor addresses. Remember the key,
// never the transferred geometry.
const furnished=new WeakMap()
const roomKey=(scene,view)=>geometryID(scene)+'/'+(view?.rooms?.key??'')
function buildForView(scene,view,g,motion){
 const city=prepareDistrict(scene,view,g,motion)
 if(g?.version>=2)furnished.set(g,roomKey(scene,view))
 return city
}

// The vector streets and the height field have independent coverage and caches.
// A missing source must never silently substitute a fictional city.
async function terrain(lat,lon){
 const p=overlooks.find(p=>Math.abs(p.lat-lat)<.000001&&Math.abs(p.lon-lon)<.000001)
 if(p)try{
   const {relief}=await fetch('./locations/'+p.id+'.json?v=a24778a34563').then(r=>r.json())
   relief.y=Float32Array.from(relief.y)
   return relief
 }catch{}
 return reliefAt(lat,lon)
}
export async function district(job,vector=extract,elevation=terrain){
 const {kind,lat,lon,ox=0,oz=0,origin=[lat,lon]}=job
 // A map comes as it is today. The scene says of which year it is wanted.
 if(job.g&&job.scene)job={...job,g:mapFor(job.g,job.scene)}
 if(kind==='year')return true
 if(kind==='synthetic')return generatedTile(job)
 if(kind==='plant')return takePlant(job.recipe)
 // The famous buildings around it have files of their own.
 if(job.g&&kind!=='place')await fetchFamous(job.g)
 if(kind==='mesh'){
   // The makers of what stands there come first: a kind may live in a file of its own.
   if(job.scene.made?.length)await ready(job.scene.made)
   return buildForView(job.scene,job.view,job.g,job.motion)
 }
 if(kind==='traffic')return trafficAhead(job)
 if(kind==='field')return generateField(job.field,job.seed,ox,oz)
 if(kind==='place')return placeSummary(job.g)
 if(kind==='what'){
   // What a camera sees was built here. After a while that map has gone, and
   // with it where everything stands.
   const {g,scene,view,hit}=job
   if(g.version>=2&&(!settleShops.kept(g,scene.seed)||view?.rooms&&furnished.get(g)!==roomKey(scene,view))){
     buildForView(scene,view,g)
   }
   return whatStands(g,hit,scene.seed)
 }
 if(kind!=='map'||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180)throw Error('Invalid location')
 const famous=fetchFamous({lat,lon})
 const [map,land]=await Promise.allSettled([vector(lat,lon,undefined,[...origin,ox,oz]),job.relief?elevation(lat,lon):null])
 if(!map.value&&!land.value)throw Error('No data at this location')
 const g=map.value||{lat,lon,roads:[],water:[],buildings:[],green:[],noMap:true}
 g.lat=lat;g.lon=lon;g.ox=ox;g.oz=oz
 if(land.value)g.relief=land.value
 else if(job.relief)g.noRelief=true
 if(job.coverSeed!=null)g.coverSeed=job.coverSeed
 await famous
 // The facts first: how wide a road is decides what is level ground.
 complete(g)
 // The colour of the land may come a little later than its streets, but nobody waits long for it.
 g.biome=await mappedBiome(g,job.later?await Promise.race([job.later,new Promise(done=>setTimeout(done,1500))]):job.colour)
 // Before the land: a garden has other trees than a wood, and a plot is level.
 settleVillages(g,origin)
 return nativeTrees(prepareLand(g))
}
