// One chart per anatomical part. A plant has three kinds of moving
// group, with IDs -2 for grass, -1 for the pollinator and 1..N for the
// individual flowers. A subdivision introduces no new material sites.
import {digest,here,seedOf} from './continuum.js?v=1f299a82ae99'
import {localMaterial} from './surface-material.js?v=1f299a82ae99'

export function patchScale(surface){
 // Fixed cross sections in the undeformed patch, independent of the
 // triangulation eventually chosen for the silhouettes.
 const length=along=>{
   let p=along(0),sum=0
   for(let i=1;i<=8;i++){
     const q=along(i/8)
     sum+=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
     p=q
   }
   return sum
 }
 return [length(u=>surface(u,.5)),length(v=>surface(.5,v))]
}
export function plantIndex(mesh,group,part){
 const head=mesh[2]
 return head+mesh[head+2+group]+4*(part-1)
}
export function addressPlant(source,s,items,vertices){
 const {root,path}=here(s)
 const lengths=[]
 for(const q of items)if(q[11]<0){
   const g=q[15]+2
   lengths[g]=Math.max(lengths[g]||0,-q[11])
 }
 const table=new Array((lengths.length+3)&~3).fill(0)
 let count=table.length
 for(let i=0;i<lengths.length;i++){
   table[i]=count
   count+=4*(lengths[i]||0)
 }
 // Keep the ordinary threaded hierarchy. The header and each material
 // offset are mesh-relative so instances can move in the resident pack.
 const mesh=new Float32Array(source.length+count)
 const end=source[1]
 mesh.set(source.subarray(0,end))
 mesh[1]+=count
 mesh[2]=end
 mesh.set(table,end)
 mesh.set(source.subarray(end),mesh[1])
 for(let j=4;j<end;j+=8)if(mesh[j+7])mesh[j+7]+=count
 for(const q of items){
   const part=-q[11]
   if(part<=0)continue
   const group=q[15],k=plantIndex(mesh,group,part)
   if(mesh[k]&&!q.metric)continue
   const hit=Object.assign([-4,0,0,0,0,q[3]],{part:[group,part,0,0,0,q[3]]})
   const {mode,material}=localMaterial(s,hit)
   const key=seedOf(digest(root,path,['plant',group,part]),mode)
   // Each fine branched hair is a single triangle. Its long and short
   // sides define its own two intrinsic lengths.
   const dist=(a,b)=>Math.hypot(...[0,1,2].map(i=>vertices[8*a+i]-vertices[8*b+i]))
   const span=q.metric??(q[7]?[0,0]:[dist(q[8],q[10]),dist(q[8],q[9])])
   mesh.set([key,material,...span],k)
 }
 return mesh
}
