// A dry district has a single analytic ground plane. Cut a rectangle
// out of that plane and fill it with the complement of the canal rings.
// Side faces must stop at junctions between waterways. Everything here
// lives in the map's frame and survives a camera move or a change of light.
import {MARINE} from './solids.js?v=a24778a34563'
import {earcut} from './geo.js?v=a24778a34563'
import {parcelsOf} from './earth-ground.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {boundsOf} from './cells.js?v=a24778a34563'
const {abs,min,max,hypot,ceil,atan2}=Math
const meshes=new WeakMap()
export function canalBanks(g){
 let mesh=meshes.get(g.water)
 if(mesh)return mesh
 const water=g.water.filter(q=>q[2]===g.canalLevel)
 if(!water.length)return null
 const rings=water.map(([,p])=>({p,b:boundsOf(p)}))
 const left=min(...rings.map(q=>q.b[0])),right=max(...rings.map(q=>q.b[2]))
 const back=min(...rings.map(q=>q.b[1])),front=max(...rings.map(q=>q.b[3]))
 const hole=[(left+right)/2,(back+front)/2,1,0,(right-left)/2,(front-back)/2]
 const sides=[]
 const wet=(x,z)=>rings.some(({b,p})=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&inside(x,z,p))
 // A canal leaving the extract has no end wall.
 for(const {p} of rings)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const x=p[j],z=p[j+1],X=p[i],Z=p[i+1],dx=X-x,dz=Z-z,l=hypot(dx,dz)
   if(l<.02||dx===0&&(x===left||x===right)||dz===0&&(z===front||z===back))continue
   // Another canal may cut only partway through a long bank. Between
   // consecutive intersections the water on either side cannot change.
   const cuts=[0,1]
   for(const {p:ring,b} of rings){
     if(ring===p||max(x,X)<b[0]||max(z,Z)<b[1]||min(x,X)>b[2]||min(z,Z)>b[3])continue
     for(let k=0,r=ring.length-2;k<ring.length;r=k,k+=2){
       const a=ring[r]-x,c=ring[r+1]-z,u=ring[k]-ring[r],v=ring[k+1]-ring[r+1]
       const cross=dx*v-dz*u
       if(abs(cross)<1e-10)continue
       const t=(a*v-c*u)/cross,s=(a*dz-c*dx)/cross
       if(t>0&&t<1&&s>=-1e-9&&s<=1+1e-9)cuts.push(t)
     }
   }
   const u=dz/l,v=-dx/l,yaw=atan2(dx,dz)
   cuts.sort((a,b)=>a-b)
   for(let k=1;k<cuts.length;k++){
     const span=(cuts[k]-cuts[k-1])*l
     if(span<.005)continue
     const t=(cuts[k]+cuts[k-1])/2,a=x+t*dx,b=z+t*dz
     const pos=wet(a+u*.001,b+v*.001),neg=wet(a-u*.001,b-v*.001)
     if(pos===neg)continue
     const d=pos?-1:1
     sides.push({x:a,z:b,nx:d*u,nz:d*v,l:span,yaw})
   }
 }
 const shore=islands(sides,wet,left,back,right,front)??{sides,dry:sweep(water,left,back,right,front)}
 mesh={...shore,hole}
 meshes.set(g.water,mesh)
 return mesh
}
// Follow each bank with dry land on the right. Include the district
// boundary where it closes a dry parcel. Weld coincident vertices
// to a micrometre, far below the source precision. An open contour
// or an area mismatch falls back to a sweep of the original rings.
function islands(sides,wet,left,back,right,front){
 const nodes=new Map(),dry=[],edges=[]
 const get=(x,z)=>{
   const key=Math.round(x*1e6)+','+Math.round(z*1e6)
   if(!nodes.has(key))nodes.set(key,{x,z,next:[]})
   return nodes.get(key)
 }
 const link=(p,q,side)=>{
   if(p===q||p.next.some(e=>e.q===q))return
   const e={p,q}
   edges.push(e);p.next.push(e)
   if(side)banks.push(side)
 }
 const banks=[]
 for(const side of sides){
   const {x,z,nx,nz,l}=side,dx=nz*l/2,dz=-nx*l/2
   link(get(x+dx,z+dz),get(x-dx,z-dz),side)
 }
 for(const x of [left,right])for(const z of [back,front])get(x,z)
 for(const [k,edge,a,d] of [['x',left,'z',1],['z',front,'x',1],['x',right,'z',-1],['z',back,'x',-1]]){
   const line=[...nodes.values()].filter(q=>abs(q[k]-edge)<1e-6).sort((p,q)=>d*(p[a]-q[a]))
   for(let i=1;i<line.length;i++){
     const p=line[i-1],q=line[i]
     if(!wet((p.x+q.x)/2+(k==='x'?d*.001:0),(p.z+q.z)/2-(k==='z'?d*.001:0)))link(p,q)
   }
 }
 const lots=[],cuts=[]
 for(const root of edges){
   if(root.seen)continue
   let area=0,e=root
   const p=[]
   do{
     if(!e||e.seen)return null
     const {p:a,q:b}=e
     e.seen=true;p.push(a.x,a.z)
     area+=b.x*a.z-a.x*b.z
     e=b.next[0]
     if(b.next.length>1){
       // Two islands can touch at one vertex. The smallest turn
       // from the incoming bank, looking back, bounds this island.
       const turn=k=>(atan2(k.q.z-b.z,k.q.x-b.x)-atan2(a.z-b.z,a.x-b.x)+2*Math.PI)%(2*Math.PI)
       for(const k of b.next)if(turn(k)<turn(e))e=k
     }
   }while(e!==root)
   if(p.length>=6)(area>0?lots:cuts).push({p,area,holes:[]})
 }
 lots.sort((a,b)=>a.area-b.area)
 for(const cut of cuts){
   const owner=lots.find(q=>inside(cut.p[0],cut.p[1],q.p))
   if(!owner)return null
   owner.holes.push(cut)
 }
 for(const lot of lots){
   const holes=[],p=lot.p
   let area=lot.area
   for(const cut of lot.holes){holes.push(p.length/2);p.push(...cut.p);area+=cut.area}
   const indices=earcut(p,holes),at=i=>[p[2*i],p[2*i+1]]
   let sum=0
   for(let j=0;j<indices.length;j+=3){
     const a=at(indices[j]),b=at(indices[j+1]),c=at(indices[j+2])
     const twice=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
     sum+=abs(twice)
     dry.push(twice<0?[a,b,c]:[a,c,b])
   }
   if(abs(area-sum)>1e-4)return null
 }
 return {dry,sides:banks}
}
function sweep(water,left,back,right,front){
 const clip=parcelsOf({water},[]),dry=[]
 // The sweep is local. Polygons at opposite ends of the city can
 // neither split one another's faces nor slow down the same query.
 const m=ceil((right-left)/128),n=ceil((front-back)/128)
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   const at=u=>left+(right-left)*u/m,to=v=>back+(front-back)*v/n
   const x=at(i),X=at(i+1),z=to(j),Z=to(j+1)
   const q=[[x,z],[x,Z],[X,Z],[X,z]],parts=clip(q,7)
   if(parts)for(const [t] of parts)dry.push(t)
   else dry.push([q[0],q[1],q[2]],[q[0],q[2],q[3]])
 }
 return dry
}
export function raiseBanks(A,box,facet,g,ground,stone){
 const mesh=canalBanks(g)
 if(!mesh)return null
 const {dry,sides,hole}=mesh
 const lift=([x,z])=>[x,0,z]
 for(const [a,b,c] of dry)facet(lift(a),lift(b),lift(c),ground)
 const h=(.35-g.canalLevel)/2
 for(const {x,z,nx,nz,l,yaw} of sides)box(A,x+nx*.08,-h,z+nz*.08,7,.086,h,l/2+.02,yaw,...stone,MARINE)
 return hole
}

// Intersect the outward normal through the middle of a frontage
// with a dry bank that faces the same stretch of water.
export function setback(sides,e){
 const x=e.x+e.dx*e.l/2,z=e.z+e.dz*e.l/2
 let out=Infinity
 for(const q of sides){
   const dot=e.nx*q.nx+e.nz*q.nz
   if(dot>-.81)continue
   const u=q.x-x,v=q.z-z,d=(u*q.nx+v*q.nz)/dot
   if(d<-.3||d>min(16,out))continue
   if(abs((u-d*e.nx)*q.nz-(v-d*e.nz)*q.nx)<q.l*.5+.1)out=d
 }
 return out
}
