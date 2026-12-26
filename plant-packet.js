import {poseGarden,pollinatorBasis,pollinatorPose} from './garden.js?v=1f299a82ae99'
// Share repeated topology while preserving every triangle. The coordinates, normals,
// material addresses and bounds remain f32, including the smallest hairs.
// A bed has a pose and per-part properties. Its vertices' UVs and indices
// depend only on the botanical topology, so store them once for all beds.
// A plant without a worker is a prefix of the same construction.

function plantRuns(m,order,groupSize){
 const runs=[],{min,max}=Math
 const area=(x,y,z)=>x*y+x*z+y*z
 for(let i=0;i<order.length;){
   runs.push(i)
   const end=min(i+groupSize,order.length)
   if(groupSize>2||end-i<2){i=end;continue}
   const a=m[1]+order[i]*16,b=m[1]+order[i+1]*16
   const A=area(m[a+4]-m[a],m[a+5]-m[a+1],m[a+6]-m[a+2])
   const B=area(m[b+4]-m[b],m[b+5]-m[b+1],m[b+6]-m[b+2])
   const C=area(max(m[a+4],m[b+4])-min(m[a],m[b]),
      max(m[a+5],m[b+5])-min(m[a+1],m[b+1]),
      max(m[a+6],m[b+6])-min(m[a+2],m[b+2]))
   if(C>1.05*(A+B))runs.push(i+1)
   i=end
 }
 runs.push(order.length)
 return Uint16Array.from(runs)
}

// Tighter clusters when a packet has fewer instances. All four
// layouts fit in the minimum 5 MiB, independent of device or quality.
// The run order breaks ties on coincident edges and shares indices across
// unrelated poses. Split that fixed sequence where the surface-area cost of
// its two children is lowest. Never partition using a sampled shutter pose.
// Large children are cheap to promote. Thread their children directly.
function plantBounds(m,order,runs,sort=false){
 const n=runs.length-1,capacity=2*n-1
 const lo=new Float32Array(n*6),suffix=new Float64Array(n)
 const escape=new Uint16Array(capacity),child=new Int32Array(capacity)
 const {min,max}=Math
 let x,y,z,X,Y,Z
 function reset(){x=y=z=Infinity;X=Y=Z=-Infinity}
 function add(a,k){
   x=min(x,a[k]);y=min(y,a[k+1]);z=min(z,a[k+2])
   X=max(X,a[k+4]);Y=max(Y,a[k+5]);Z=max(Z,a[k+6])
 }
 for(let i=0;i<n;i++){
   reset()
   for(let j=runs[i];j<runs[i+1];j++)add(m,m[1]+order[j]*16)
   const k=6*i
   lo[k]=x;lo[k+1]=y;lo[k+2]=z
   lo[k+3]=X;lo[k+4]=Y;lo[k+5]=Z
 }
 const rank=sort?Uint16Array.from({length:n},(_,i)=>i).sort((a,b)=>order[runs[a]]-order[runs[b]]):null
 function extend(i){
   const k=6*(rank?rank[i]:i)
   x=min(x,lo[k]);y=min(y,lo[k+1]);z=min(z,lo[k+2])
   X=max(X,lo[k+3]);Y=max(Y,lo[k+4]);Z=max(Z,lo[k+5])
   const a=X-x,b=Y-y,c=Z-z
   return a*b+a*c+b*c
 }
 let nodes=0
 function thread(first,end,parent){
   if(first+1===end){child[nodes]=~(rank?rank[first]:first);nodes++;return}
   reset()
   for(let i=end;i>first;){
     --i
     suffix[i]=extend(i)*(end-i)
   }
   const area=suffix[first]/(end-first)
   const keep=area<parent*.52,index=nodes
   if(keep)nodes++
   // Limit depth even on long runs of degenerate faces.
   const margin=max(1,(end-first)>>4)
   reset()
   let best=Infinity,mid=(first+end)>>1
   for(let i=first;i<end-margin;){
     const cost=extend(i++)*(i-first)+suffix[i]
     if(i-first>=margin&&cost<best){mid=i;best=cost}
   }
   thread(first,mid,keep?area:parent)
   thread(mid,end,keep?area:parent)
   if(keep)escape[index]=nodes
 }
 thread(0,n,Infinity)
 // A promoted node can have more than two children. Each child stores
 // the escape for the next sibling, also used by the intersection loop.
 for(let j=0;j<nodes;j++)if(child[j]<0)escape[j]=j+1
 return {nodes,escape:escape.slice(0,nodes),child:child.slice(0,nodes)}
}

const groups=[2,4,8,16].map(size=>[size,new WeakMap()])
function plan(mesh,[groupSize,layouts]){
 const {order,static:m,dynamic:v}=mesh
 if(!order)throw Error('Missing plant construction order')
 if(layouts.has(order))return layouts.get(order)
 const index=new Uint16Array(order.length),parts=[],ids=new Map()
 for(let i=0;i<order.length;i++){
   const k=m[1]+16*order[i]
   // Signed ordinals identify anatomical patches. The wing uses a
   // positive film seed and a signed UV strip, with distinct edge tints.
   const key=m[k+11]<0?m[k+11]-(2+m[k+15])*4096:
     [Math.floor(.5-v[m[k+8]*8+7]),m[k+11],m[k+12],m[k+13],m[k+14]].join('/')
   if(!ids.has(key)){ids.set(key,parts.length);parts.push(k)}
   index[i]=ids.get(key)
 }
 const rest=mesh.restShape??m,runs=plantRuns(rest,order,groupSize)
 const leaves=runs.length-1
 const {nodes,escape,child}=plantBounds(rest,order,runs)
 const table=m[1]-m[2]
 const size=4+nodes*8+table+16*parts.length
 // Compile the topology once. Each dense leaf refers to its distinct
 // corners and analytic ellipsoids, so no intermediate triangle tree is
 // materialised or refitted at shutter times.
 const slots=new Uint16Array(order.length)
 const ranges=new Uint32Array(leaves+1),addresses=[]
 const visited=new Uint16Array(v.length/8)
 for(let j=0;j<leaves;j++){
   ranges[j]=addresses.length
   for(let i=runs[j];i<runs[j+1];i++){
     const k=m[1]+16*order[i]
     if(m[k+7]){
       slots[order[i]]=index[i]
       addresses.push(~(16*index[i]))
     }else for(let f=k+8;f<=k+10;f++){
       const a=m[f]
       if(visited[a]===j+1)continue
       visited[a]=j+1;addresses.push(a*6)
     }
   }
 }
 ranges[leaves]=addresses.length
 // Triangles share this material record. Their bounds live on the
 // leaf, never in the unused slots of a representative triangle.
 const records=new Float32Array(parts.length*16),balls=[]
 for(const [i,k] of parts.entries()){
   const at=16*i
   records[at+3]=m[k+3];records[at+7]=m[k+7]
   records.set(m.subarray(k+9,k+16),at+9)
   if(m[k+7])balls.push(i)
 }
 const value={index,parts,records,balls,escape,child,runs,nodes,size,table,slots,ranges,corners:Int32Array.from(addresses)}
 layouts.set(order,value)
 return value
}

function topology(vertices,first,mesh,group){
 const {static:m,dynamic:v,order}=mesh,{index}=plan(mesh,group)
 const uv=v.length/4
 // Components use the exact same UV parameterization across poses.
 for(let i=0;i<uv;i++){
   const t=v[i*4+3]
   if(first)vertices[i]=t
   else if(vertices[i]!==t)throw Error('Incompatible plant UV coordinates')
 }
 for(let i=0;i<order.length;i++){
   const k=m[1]+16*order[i],base=vertices.topology+4*i
   // Ellipsoids have no vertex indices. This tag lets both kernels
   // reject triangle misses without loading their material records.
   const ball=m[k+8]+m[k+9]+m[k+10]===0
   if(ball!==!!m[k+7])throw Error('Invalid plant primitive indices')
   for(let j=0;j<4;j++){
     const t=j===3?index[i]:m[k+8+j]
     if(first)vertices[base+j]=t
     else if(vertices[base+j]!==t)throw Error('Incompatible plant patch topology')
   }
 }
}

// An immutable construction order identifies its UVs and anatomical
// ordinals for every pose. Validate each neighbour once per layout,
// before it shares indices. Keep one template,
// independent of shutter length, seed changes and the residency budget.
let layout
function header(meshes,full,group,uv,head){
 if(layout?.owner!==full.order||layout.uv!==uv||layout.data.length!==head){
   const data=new Float32Array(head)
   data.topology=uv
   topology(data,true,full,group)
   layout={owner:full.order,uv,data,tag:Object.freeze({words:head}),compatible:new WeakSet([full.order])}
 }
 for(const mesh of meshes){
   if(layout.compatible.has(mesh.order))continue
   topology(layout.data,false,mesh,group)
   layout.compatible.add(mesh.order)
 }
 return layout
}
// Fit a second set of slabs along the wing. Vertex data and material
// records remain shared. Long rays use the original garden bounds.
// Scratch is reused between instances, never retained by the film.
let scratch=new Float32Array(0)
// A close ray uses neighborhoods of the rest mesh. Store runs in
// spatial order, but continue to address the immutable corner table
// in creation order. Both kernels use this address to break exact ties.
const alternates=new WeakMap()
function spatial(mesh,group){
 const layout=plan(mesh,group)
 let alternate=alternates.get(layout)
 if(!alternate){
   alternate={...layout,...plantBounds(mesh.restShape??mesh.static,mesh.order,layout.runs,true)}
   alternates.set(layout,alternate)
 }
 return alternate
}
// Pollinators come last in the shared vertex chart. If a bed's joints
// have exactly the same coordinates, only their leaves of the BVH and
// the ancestors of those leaves can move. Compile the dependency list
// once, in the same bottom-up order used for an entirely new pose.
function pollinatorNodes(layout,first){
 if(layout.animated)return layout.animated
 const {nodes,child,escape,ranges,corners}=layout
 const touched=new Uint8Array(nodes)
 for(let j=nodes-1;j>=0;j--){
   const leaf=~child[j]
   if(leaf>=0){
     for(let i=ranges[leaf];i<ranges[leaf+1];i++){
       if(corners[i]>=first){touched[j]=1;break}
     }
   }else for(let i=j+1;i<escape[j];i=escape[i]){
     if(touched[i]){touched[j]=1;break}
   }
 }
 const active=[]
 for(let j=0;j<nodes;j++)if(touched[j])active.push(j)
 return layout.animated=Uint16Array.from(active)
}

function write(detail,vertices,base,pose,mesh,group,extra,side,previous,poses){
 const {static:m}=mesh
 const layout=plan(mesh,group)
 const {parts,records,balls,nodes,table,slots}=layout
 const v=vertices.subarray(pose,pose+mesh.dynamic.length*3/4)
 const axes=extra?{}:null
 const header=4+8*nodes+extra
 // Negative fourth word tags an indexed pose. It cannot collide with
 // the positive number of shutter samples used for silk.
 detail.set([nodes,header+table,header,-pose],base)
 detail.set(m.subarray(m[2],m[1]),base+header)
 const start=base+header+table
 // Never keep the old packet alive from the new one. A weak key
 // identifies its immutable local mesh. Time alone cannot authorize
 // reuse (editing a stem at a frozen instant must invalidate the fit).
 const stem=mesh.base
 const prior=stem&&!stem.grass?.length?previous?.poses?.get(stem):null
 const shared=prior&&prior.layout===layout&&prior.topology===vertices.topology&&
   prior.points.length===mesh.points.length&&prior.points.every((x,i)=>x===mesh.points[i])
 const fixed=stem?.butterfly?stem.butterfly.start/4*3:v.length
 if(stem&&!stem.grass?.length){
   const tag=shared?prior.tag:{}
   poses.set(stem,{layout,topology:vertices.topology,base,pose,start,points:mesh.points,tag})
   vertices.fixed.push({start:pose,end:pose+fixed,tag})
 }
 if(shared){
   detail.set(previous.detail.subarray(prior.base+4,prior.base+4+8*nodes),base+4)
   detail.set(previous.detail.subarray(prior.start,prior.start+records.length),start)
   v.set(previous.vertices.subarray(prior.pose,prior.pose+fixed))
 }else detail.set(records,start)
 for(let k=start+8;k<start+records.length;k+=16)detail[k]=pose
 if(!mesh.base)for(const j of balls){
   const k=parts[j],i=start+16*j
   for(let a=0;a<3;a++){
     detail[i+a]=m[k+a]
     detail[i+4+a]=m[k+4+a]
   }
 }
 if(shared){
   if(stem.butterfly)pollinatorPose(stem,mesh.points,mesh.time,v,axes,3)
 }else if(stem)poseGarden(stem,mesh.points,mesh.time,mesh.wind,v,detail.subarray(start),slots,axes)
 else{
   const input=mesh.dynamic
   for(let i=0,j=0;i<input.length;i+=4){
     v[j++]=input[i];v[j++]=input[i+1];v[j++]=input[i+2]
   }
 }
 refit(detail,vertices.topology,base+4,layout,v,detail,start,shared?pollinatorNodes(layout,fixed):null)
 if(!extra)return
 const at=base+4+8*nodes
 const basis=pollinatorBasis(axes,side)
 for(let k=0;k<3;k++)detail.set(basis[k],at+k*4)
 detail[at+3]=.5
 if(scratch.length<v.length+records.length)scratch=new Float32Array(v.length+records.length)
 const a=detail.subarray(at,at+12)
 for(let i=0;i<v.length;i+=6){
   const x=v[i],y=v[i+1],z=v[i+2]
   scratch[i]=x*a[0]+y*a[1]+z*a[2]
   scratch[i+1]=x*a[4]+y*a[5]+z*a[6]
   scratch[i+2]=x*a[8]+y*a[9]+z*a[10]
 }
 for(const j of balls){
   const k=start+16*j
   for(let d=0;d<3;d++){
     // The support radius of an ellipsoid along an axis is the
     // length of the axis scaled by its three radii. Rotating the
     // outer box instead inflates the bounds on narrow antennae.
     let centre=0,r2=0
     for(let f=0;f<3;f++){
       const c=a[d*4+f]*.5
       const lo=detail[k+f],hi=detail[k+f+4]
       const r=c*(hi-lo)
       centre+=c*(lo+hi)
       r2+=r*r
     }
     const radius=Math.sqrt(r2)
     scratch[v.length+16*j+d]=centre-radius
     scratch[v.length+16*j+d+4]=centre+radius
   }
 }
 refit(detail,vertices.topology,at+12,spatial(mesh,group),scratch,scratch,v.length)
}
function refit(detail,topology,firstNode,layout,v,records,start,active=null){
 const {nodes,child,escape,runs,ranges,corners}=layout
 for(let i=(active?active.length:nodes)-1;i>=0;i--){
   const j=active?active[i]:i
   const k=firstNode+8*j,right=child[j]
   detail[k+3]=escape[j]
   if(right<0){
     const first=~right
     const begin=runs[first],last=runs[first+1]
     let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X
     for(let i=ranges[first];i<ranges[first+1];i++){
       const a=corners[i]
       if(a<0){
         const q=start+~a
         x=Math.min(x,records[q]);y=Math.min(y,records[q+1]);z=Math.min(z,records[q+2])
         X=Math.max(X,records[q+4]);Y=Math.max(Y,records[q+5]);Z=Math.max(Z,records[q+6])
       }else{
         const u=v[a],t=v[a+1],w=v[a+2]
         x=Math.min(x,u);y=Math.min(y,t);z=Math.min(z,w)
         X=Math.max(X,u);Y=Math.max(Y,t);Z=Math.max(Z,w)
       }
     }
     detail[k]=x-.000002;detail[k+1]=y-.000002;detail[k+2]=z-.000002
     detail[k+4]=X+.000002;detail[k+5]=Y+.000002;detail[k+6]=Z+.000002
     // An exact integer (< 2^24) packs the index and the run length.
     detail[k+7]=(topology+4*begin)*32+last-begin
   }else{
     const a=k+8
     for(let c=0;c<3;c++){
       let low=detail[a+c],high=detail[a+c+4]
       for(let i=escape[j+1];i<escape[j];i=escape[i]){
         const b=firstNode+8*i
         low=Math.min(low,detail[b+c]);high=Math.max(high,detail[b+c+4])
       }
       detail[k+c]=low;detail[k+c+4]=high
     }
   }
 }
}

export function compactPlants(entries,distant=false,previous=null){
 const meshes=entries.map(e=>e.mesh)
 const n=meshes.length,group=groups[distant?3:n<4?0:n<=5?1:n===6?2:3]
 const full=meshes.reduce((a,b)=>a.dynamic.length>=b.dynamic.length?a:b)
 // Addresses in a dense leaf and the following wing chart are in
 // whole vec4s. Round both boundaries even for an odd vertex count.
 const align=n=>(n+3)&~3
 const uv=align(full.dynamic.length/4),head=uv+4*full.order.length
 if(head>2**19)throw RangeError('Plant indices exceed f32 addressing')
 const size=meshes.reduce((n,m)=>n+m.dynamic.length*3/4,head)
 const vertices=new Float32Array(align(size))
 vertices.topology=uv
 const {data,tag}=header(meshes,full,group,uv,head)
 vertices.set(data)
 vertices.layout=tag
 vertices.fixed=[]
 const poses=new WeakMap()
 let total=0
 const offsets=meshes.map(m=>{
   const k=total
   total+=plan(m,group).size
   return k
 })
 // The acceleration representation must fit the smallest cache,
 // regardless of device. It never replaces any geometry.
 const supplement=!distant&&n<=3&&meshes[0].base?.butterfly?.bee?12+8*spatial(meshes[0],group).nodes:0
 const extra=total+supplement+vertices.length<=5*1024**2/4?supplement:0
 if(extra)for(let i=1;i<offsets.length;i++)offsets[i]+=extra
 const detail=new Float32Array(total+extra)
 let pose=head
 for(const [i,m] of meshes.entries()){
   write(detail,vertices,offsets[i],pose,m,group,i===0?extra:0,entries[i].wing,previous,poses)
   pose+=m.dynamic.length*3/4
 }
 return {detail,vertices,offsets,poses}
}
