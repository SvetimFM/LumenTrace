// District -> a small threaded tree of instances -> a mesh in each bed's own
// metre frame. All generated beds are parallel to the local promenade. Keep
// their vertex positions small even if the district's origin has shifted.
const coord=[0,1,2],MiB=1048576
export const maxBeds=8
let budget=12
export function setBedBudget(mib){budget=[5,12,24].includes(mib)?mib:12}
export function bedBudget(){return budget*MiB}
const packets=new WeakMap()
export function assemble(parts,frame,params,bytes=bedBudget()){
 const entries=[]
 const c=Math.cos(frame.heading),b=Math.sin(frame.heading)
 let nodes=0,verts=0,primitives=0
 for(const {patch,anchor,mesh} of parts){
   if(entries.length===maxBeds)break
   const n=mesh.static.length,v=mesh.dynamic.length
   if((nodes+n+verts+v)*4>bytes||nodes+n>5242880||verts+v>1048576)break
   if((patch.heading??frame.heading)!==frame.heading)throw RangeError('Incompatible planting axes')
   const [x,y,z]=anchor.map((p,i)=>p-frame.anchor[i])
   const shift=[x*c-z*b,y,x*b+z*c]
   const k=entries.length
   // xyz translation to the shared camera frame and index into the packed
   // node buffer. The corresponding map anchor suppresses only its own proxies.
   params.set([...shift,nodes,...anchor,0],368+8*k)
   const min=coord.map(j=>shift[j]+mesh.static[j+4]-.00001)
   const max=coord.map(j=>shift[j]+mesh.static[j+8]+.00001)
   entries.push({k,mesh,min,max})
   nodes+=n;verts+=v;primitives+=(mesh.static[0]+1)/2
 }
 if(!entries.length)throw RangeError('Planting exceeds available memory')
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
 const first=entries[0].mesh
 let detail=first.static,vertices=first.dynamic
 if(entries.length>1){
   let packet=packets.get(first.static)
   if(!packet||packet.sources.length!==entries.length||entries.some(({mesh},i)=>packet.sources[i]!==mesh)){
     detail=new Float32Array(nodes);vertices=new Float32Array(verts)
     let base=0,offset=0
     for(const {mesh} of entries){
       const a=mesh.static
       detail.set(a,base);vertices.set(mesh.dynamic,offset)
       // Child escape pointers and primitive offsets stay local to the
       // hierarchy. Only triangle vertices index the shared vertex buffer.
       if(offset)for(let j=base+a[1];j<base+a.length;j+=16)if(!detail[j+7]){
         detail[j+8]+=offset/8;detail[j+9]+=offset/8;detail[j+10]+=offset/8
       }
       base+=a.length;offset+=mesh.dynamic.length
     }
     packet={detail,vertices,sources:entries.map(r=>r.mesh)}
     packets.set(first.static,packet)
   }
   detail=packet.detail;vertices=packet.vertices
 }
 return {detail,vertices,ids,primitives,bytes:4*(nodes+verts)}
}
