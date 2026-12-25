import {plantingTag} from './continuum.js?v=21db25e10399'
import {compactPlants} from './plant-packet.js?v=21db25e10399'
// District -> a small threaded tree of instances -> a mesh in each bed's own
// metre frame. All generated beds are parallel to the local promenade. Keep
// their vertex positions small even if the district's origin has shifted.
const coord=[0,1,2],MiB=1048576
export const maxBeds=8
let budget=12
export function setBedBudget(mib){
 const size=[5,12,24].includes(mib)?mib:12
 if(size!==budget){budget=size;packets.clear();resident=0}
}
export function bedBudget(){return budget*MiB}
// The worker and GPU keep one current packet. Bound reuse on the CPU
// as the eye rotates among different first instances. Numeric keys
// refer to immutable poses without retaining all source hierarchies.
const packets=new Map(),poseIDs=new WeakMap()
let sequence=0,resident=0,latest
export const cachedPlantBytes=()=>resident
function poseKey({mesh}){
 if(!poseIDs.has(mesh))poseIDs.set(mesh,++sequence)
 return poseIDs.get(mesh)
}
function keep(key,packet){
 const bytes=packet.detail.byteLength+packet.vertices.byteLength
 if(bytes>bedBudget())return
 while(resident+bytes>bedBudget()){
   const oldest=packets.keys().next().value
   resident-=packets.get(oldest).bytes
   packets.delete(oldest)
 }
 packet.bytes=bytes
 packets.set(key,packet)
 resident+=bytes
}
export function assemble(parts,frame,params,bytes=bedBudget(),distant=false){
 const entries=parts.slice(0,maxBeds)
 if(!entries.length)throw RangeError('No planting to assemble')
 const c=Math.cos(frame.heading),b=Math.sin(frame.heading)
 const first=entries[0].mesh
 let detail=first.static,vertices=first.dynamic,primitives=0,offsets=[0]
 // All multi-bed frames share topology. The storage ceiling controls
 // retention only. It never changes traversal order or visibility.
 if(entries.length>1||first.base){
   const key=+distant+'/'+(entries[0].wing||0)+'/'+entries.map(poseKey).join('/')
   let packet=packets.get(key)
   if(packet){
     packets.delete(key)
     packets.set(key,packet)
   }else{
     packet=compactPlants(entries,distant,packets.get(latest))
     keep(key,packet)
   }
   latest=key
   ;({detail,vertices,offsets}=packet)
 }
 for(const [k,{patch,anchor,mesh}] of entries.entries()){
   if((patch.heading??frame.heading)!==frame.heading)throw RangeError('Incompatible planting axes')
   const [x,y,z]=anchor.map((p,i)=>p-frame.anchor[i])
   const shift=[x*c-z*b,y,x*b+z*c],at=offsets[k]
   params.set([...shift,at,...anchor,plantingTag(patch.id)],368+8*k)
   const min=coord.map(j=>shift[j]+detail[at+j+4]-.00001)
   const max=coord.map(j=>shift[j]+detail[at+j+8]+.00001)
   entries[k]={k,min,max}
   primitives+=(mesh.static.length-mesh.static[1])/16
 }
 let cursor=0
 function split(rows){
   const lo=coord.map(i=>Math.min(...rows.map(r=>r.min[i])))
   const hi=coord.map(i=>Math.max(...rows.map(r=>r.max[i])))
   const at=432+8*cursor++
   if(rows.length>1){
     const axis=coord.reduce((a,j)=>hi[j]-lo[j]>hi[a]-lo[a]?j:a)
     rows.sort((a,b)=>a.min[axis]+a.max[axis]-b.min[axis]-b.max[axis])
     const mid=rows.length>>1
     split(rows.slice(0,mid));split(rows.slice(mid))
   }
   params.set([...lo,cursor,...hi,rows.length===1?rows[0].k+1:0],at)
 }
 if(entries.length>1)split(entries.slice())
 params[1090]=cursor
 const ids=parts.slice(0,entries.length).map(q=>q.patch.id)
 let signature=0
 for(const id of ids)for(const ch of String(id)+'/')signature=Math.imul(signature^ch.charCodeAt(0),16777619)
 params[1091]=signature&0xffffff
 const used=detail.byteLength+vertices.byteLength
 if(used>bytes||detail.length>5242880||vertices.length>1048576)throw RangeError('Planting exceeds available memory')
 return {detail,vertices,ids,primitives,bytes:used,distant}
}
