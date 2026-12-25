import {ready} from './made.js?v=21db25e10399'
import {takePlant} from './subjects.js?v=21db25e10399'
import {overlooks} from './overlooks.js?v=21db25e10399'
import {extract} from './live-map.js?v=21db25e10399'
import {complete} from './facts.js?v=21db25e10399'
import {reliefAt} from './relief.js?v=21db25e10399'
import {generateField} from './field.js?v=21db25e10399'
import {prepareLand} from './earth-ground.js?v=21db25e10399'
import {mappedBiome,generatedTile} from './pin-terrain.js?v=21db25e10399'
import {settleVillages} from './villages.js?v=21db25e10399'
import {nativeTrees} from './native-trees.js?v=21db25e10399'
import {prepareDistrict,trafficAhead} from './streets.js?v=21db25e10399'
import {settleShops} from './shops.js?v=21db25e10399'
import {whatStands,placeSummary} from './gazetteer.js?v=21db25e10399'
import {mapFor} from './years.js?v=21db25e10399'
import {fetchFamous} from './famous.js?v=21db25e10399'

// The vector streets and the height field have independent coverage and caches.
// A missing source must never silently substitute a fictional city.
async function terrain(lat,lon){
 const p=overlooks.find(p=>Math.abs(p.lat-lat)<.000001&&Math.abs(p.lon-lon)<.000001)
 if(p)try{
   const {relief}=await fetch('./locations/'+p.id+'.json?v=21db25e10399').then(r=>r.json())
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
   return prepareDistrict(job.scene,job.view,job.g,job.motion)
 }
 if(kind==='traffic')return trafficAhead(job)
 if(kind==='field')return generateField(job.field,job.seed,ox,oz)
 if(kind==='place')return placeSummary(job.g)
 if(kind==='what'){
   // What a camera sees was built here. After a while that map has gone, and
   // with it where everything stands.
   const {g,scene,view,hit}=job
   if(g.version>=2&&!settleShops.kept(g,scene.seed))prepareDistrict(scene,view,g)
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
