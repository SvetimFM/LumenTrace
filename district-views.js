// Street, aerial, pane, garden, film and picks all use the same resident
// district geometry. A map object denotes one exact vector/terrain extract.
// Keep its identity out of recipes and transferable worker packets.
import {indexInstances} from './actor-id.js?v=a24778a34563'

const owners=new WeakMap(),chambers=new WeakMap(),stations=new WeakMap()
export function identifyDistrict(map,city){
 owners.set(city,map)
 // Every city says where rooms are that one can be in. They belong to the map.
 if(map&&city.rooms?.length){
   if(!chambers.has(map))chambers.set(map,new Map())
   for(const r of city.rooms)if(r.station===undefined)chambers.get(map).set(r.i,r)
 }
 // And which stations there are, for stationCell() in dist/platforms.js.
 if(map&&city.station){
   if(!stations.has(map))stations.set(map,new Map())
   stations.get(map).set(city.station.i,city.station)
 }
 return indexInstances(city)
}
export const knownRooms=map=>chambers.get(map)?.values()??[]
export const knownStations=map=>stations.get(map)?.values()??[]
export const districtMap=city=>owners.get(city)

// Four entries make a linear scan cheaper than constructing compound keys.
// The limit applies to reusable acceleration buffers. Active frames own
// their references independently and the cache never invalidates them.
const recent=new Map()
let bytes=0,limit=16*1024**2
// Entering a shop replaces the walls behind the door. The rooflines,
// pavement and perches that determined the outdoor flock are unchanged.
// Match the entire recipe except the final room cell. Made geometry,
// station, survey, season and level of detail remain part of the match.
function airView({key,rooms}){
 const last=rooms&&':'+rooms.key
 return last&&key.endsWith(last)?key.slice(0,-last.length):key
}
function shareRoosts(map,city){
 if(!city.roosts||!city.boundaries||!city.geometryID||typeof city.view.key!=='string')return
 const outer=airView(city.view)
 for(const here of recent.keys()){
   if(owners.get(here)===map&&here.geometryID===city.geometryID&&here.roosts&&
      here.roosts.homes.length===city.roosts.homes.length&&here.boundaries?.length===city.boundaries.length&&
      airView(here.view)===outer){
     city.roosts=here.roosts
     return
   }
 }
}
function trim(){
 while(recent.size>4||bytes>limit){
   const oldest=recent.keys().next().value
   bytes-=recent.get(oldest)
   recent.delete(oldest)
 }
}
export const districtViews={
 get bytes(){return bytes},
 get size(){return recent.size},
 get limit(){return limit},
 set limit(n){
   if(!Number.isSafeInteger(n)||n<0)throw RangeError('Invalid district memory budget')
   limit=n
   trim()
 },
 get(map,id,view){
   for(const [city,size] of recent){
     if(owners.get(city)===map&&city.geometryID===id&&city.view.key===view.key){
       recent.delete(city)
       recent.set(city,size)
       return city
     }
   }
 },
 retain(map,city){
   // A retired district may still be on screen while the new map loads.
   if(!map||!city?.view||owners.has(city)&&owners.get(city)!==map)return city
   identifyDistrict(map,city)
   const prior=this.get(map,city.geometryID,city.view)
   if(prior===city)return city
   shareRoosts(map,city)
   if(prior){bytes-=recent.get(prior);recent.delete(prior)}
   const size=city.static.byteLength+(city.instances?.byteLength||0)+(city.boundaries?.byteLength||0)
   if(size<=limit){recent.set(city,size);bytes+=size;trim()}
   return city
 }
}
