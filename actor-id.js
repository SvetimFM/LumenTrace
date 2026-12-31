import {styleOf,tinted} from './solids.js?v=a24778a34563'
export {actorLimit,dynamicWords} from './budget.js?v=a24778a34563'
// Buffer indices and sort order are temporary. Keep the host mapping
// only while the exact immutable geometry sent with a pick is resident.
// At most two 8-word BVH nodes, a 16-word solid and one four-word
// material transform per moving part. Keep in sync with optics/street.h.
// Every participant gets a silhouette before details exhaust the packet.
const groups=new WeakMap(),cells=new WeakMap()
export function indexCells(buffer,parts){
 cells.set(buffer,parts)
 return buffer
}
export function indexActors(buffer,entries){
 groups.set(buffer,entries)
 return buffer
}
// Rigid poses belong to the same immutable leaf packet as picks. A
// different camera or a second traversal may have moved the world on.
export const rigidGroups=packet=>groups.get(packet)?.filter(g=>g.rigid)
export const posedGroups=packet=>groups.get(packet)?.filter(g=>g.rigid||g.stride)
export function tagActor(buffer,hit,offset){
 if(!(offset>=0)||!hit||!buffer)return
 const leaf=(offset-buffer[1])/16
 const cell=cells.get(buffer)?.[leaf]?.cell
 if(cell){hit.cell={...cell};return}
 const item=groups.get(buffer)?.find(g=>(g.actor||g.flight||g.animal||g.thing!=null||g.made!=null)&&leaf>=g.first&&leaf<g.end)
 if(!item)return
 // A record of scene.made (dist/made.js): the hit names its id.
 if(item.made!=null){delete hit.actorRest;hit.made=item.made;if(item.animal)hit.animal=item.animal;return}
 // One solid of a thing. The object gives the place on it, not the solid. A
 // number below 0 is the door of a shop, which the map knows by its address.
 if(item.thing!=null){
   delete hit.actorRest
   if(item.thing<0){hit[0]=-4;Object.defineProperty(hit,'instance',{value:-1-item.thing})}else hit[0]=item.thing
   return
 }
 // An animal is one skin. It answers with its name.
 if(item.animal){hit.animal=item.animal;return}
 if(item.flight){
   hit.flight=item.flight.slice()
   hit.flight[11]=item.joints[leaf]
   return
 }
 hit.actor=[item.actor.seed,+item.actor.car,item.joints?.[leaf]??0,buffer[offset+10]]
}

// Coupled lifetime. A static instance table is valid for exactly one
// packed hierarchy, including while a worker is answering an old pick.
const addresses=new WeakMap()
export function indexInstances(city){
 if(city?.instances)addresses.set(city.static,city.instances)
 return city
}
export function tagInstance(geometry,hit,offset){
 const buffer=geometry?.source??geometry
 if(!hit||!buffer||offset<buffer[1])return
 const entry=addresses.get(buffer)?.[(offset-buffer[1])/16]
 if(entry!=null&&hit[5]!==20&&![4,5].includes(hit[5]))
   Object.defineProperties(hit,{instance:{value:entry},solid:{value:offset}})
 if(tinted(buffer,offset,hit[9]))Object.defineProperty(hit,'tinted',{value:true})
 const style=styleOf(buffer,offset)
 if(style!=null)Object.defineProperty(hit,'style',{value:style})
}

// Worker replies and direct lens queries carry the same winning chart.
// A district ray is already in district coordinates, even when a plant
// elsewhere in the frame is resident. Only a lifted parent hit is tagged.
export function tagBed(patches,hit,bed){
 if(!hit)return
 if(patches?.[bed])hit.patch=patches[bed]
 if(hit.local?.[3]<0)hit.district=true
}
