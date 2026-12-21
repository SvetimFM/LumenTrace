import {takePlant} from './subjects.js?v=5e3975753feb'
import {overlooks} from './overlooks.js?v=5e3975753feb'
import {extract} from './mapdata.js?v=5e3975753feb'
import {reliefAt} from './relief.js?v=5e3975753feb'
import {generateField} from './field.js?v=5e3975753feb'
import {prepareLand} from './earth-ground.js?v=5e3975753feb'
import {mappedBiome,syntheticTile} from './pin-terrain.js?v=5e3975753feb'
import {prepareDistrict} from './streets.js?v=5e3975753feb'

// The vector streets and the height field have independent coverage and caches.
// A missing source must never silently substitute a fictional city.
async function terrain(lat,lon){
 const p=overlooks.find(p=>Math.abs(p.lat-lat)<.000001&&Math.abs(p.lon-lon)<.000001)
 if(p)try{
   const {relief}=await fetch('./locations/'+p.id+'.json?v=5e3975753feb').then(r=>r.json())
   relief.y=Float32Array.from(relief.y)
   return relief
 }catch{}
 return reliefAt(lat,lon)
}
export async function district(job,vector=extract,elevation=terrain){
 const {kind,lat,lon,ox=0,oz=0}=job
 if(kind==='synthetic')return syntheticTile(job)
 if(kind==='plant')return takePlant(job.recipe)
 if(kind==='mesh')return prepareDistrict(job.scene,job.view,job.g,job.motion)
 if(kind==='field')return generateField(job.field,job.seed,ox,oz)
 if(kind!=='map'||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180)throw Error('Invalid location')
 const [map,land]=await Promise.allSettled([vector(lat,lon),job.relief?elevation(lat,lon):null])
 if(!map.value&&!land.value)throw Error('No data at this location')
 const g=map.value||{lat,lon,roads:[],water:[],buildings:[],green:[],noMap:true}
 g.lat=lat;g.lon=lon;g.ox=ox;g.oz=oz
 if(land.value)g.relief=land.value
 else if(job.relief)g.noRelief=true
 if(job.coverSeed!=null)g.coverSeed=job.coverSeed
 g.biome=await mappedBiome(g)
 return prepareLand(g)
}
