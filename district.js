import {overlooks} from './overlooks.js?v=40ca1b4d972e'
import {extract} from './mapdata.js?v=40ca1b4d972e'
import {reliefAt} from './relief.js?v=40ca1b4d972e'
import {generateField} from './field.js?v=40ca1b4d972e'
import {buildCity} from './streets.js?v=40ca1b4d972e'

// The vector streets and the height field have independent coverage and caches.
// A missing source must never silently substitute a fictional city.
async function terrain(lat,lon){
 const p=overlooks.find(p=>Math.abs(p.lat-lat)<.000001&&Math.abs(p.lon-lon)<.000001)
 if(p)try{
   const {relief}=await fetch('./locations/'+p.id+'.json').then(r=>r.json())
   relief.y=Float32Array.from(relief.y)
   return relief
 }catch{}
 return reliefAt(lat,lon)
}
export async function district(job,vector=extract,elevation=terrain){
 const {kind,lat,lon,ox=0,oz=0}=job
 if(kind==='synthetic')return (await import('./pin-terrain.js?v=40ca1b4d972e')).syntheticTile(job)
 if(kind==='mesh')return buildCity(job.scene,job.view,job.g)
 if(kind==='field')return generateField(job.field,job.seed,ox,oz)
 if(kind!=='map'||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180)throw Error('Invalid location')
 const [map,land]=await Promise.allSettled([vector(lat,lon),job.relief?elevation(lat,lon):null])
 if(!map.value&&!land.value)throw Error('No data at this location')
 const g=map.value||{lat,lon,roads:[],water:[],buildings:[],green:[],noMap:true}
 g.ox=ox;g.oz=oz
 if(land.value)g.relief=land.value
 else if(job.relief)g.noRelief=true
 // Far from a road, frame the skyline without a checkerboard of city paving.
 g.wild=!g.roads.length&&!g.buildings.length
 return g
}
