// Buffer indices and sort order are temporary. Keep the host mapping
// only while the exact immutable geometry sent with a pick is resident.
// At most two 8-word BVH nodes, a 16-word solid and one four-word
// material transform per moving part. Keep in sync with optics/street.h.
// Every participant gets a silhouette before details exhaust the packet.
export const actorLimit=16384
export const dynamicWords=4+36*actorLimit
const groups=new WeakMap(),cells=new WeakMap()
export function indexCells(buffer,parts){
 cells.set(buffer,parts)
 return buffer
}
export function indexActors(buffer,entries){
 groups.set(buffer,entries)
 return buffer
}
export function tagActor(buffer,hit,offset){
 if(!(offset>=0)||!hit||!buffer)return
 const leaf=(offset-buffer[1])/16
 const cell=cells.get(buffer)?.[leaf]?.cell
 if(cell){hit.cell={...cell};return}
 const item=groups.get(buffer)?.find(g=>(g.actor||g.flight)&&leaf>=g.first&&leaf<g.end)
 if(!item)return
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
   Object.defineProperty(hit,'instance',{value:entry})
}

// Worker replies and direct lens queries carry the same winning chart.
// A district ray is already in district coordinates, even when a plant
// elsewhere in the frame is resident. Only a lifted parent hit is tagged.
export function tagBed(patches,hit,bed){
 if(!hit)return
 if(patches?.[bed])hit.patch=patches[bed]
 if(hit.local?.[3]<0)hit.district=true
}
