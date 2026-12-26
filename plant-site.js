import {plantIndex} from './plant-fields.js?v=0e2865b371bb'
// Rest charts for generated leaves, blossoms and insects. Resolve UV in
// the current mesh, never persist its vertex numbers. Charts stay with
// the unbent plant, so a BVH rebuild or a new subdivision is harmless.
import {subjectBase,buildSubject} from './subjects.js?v=0e2865b371bb'

const charts=new WeakMap()
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const unit=v=>v.map(x=>x/(Math.hypot(...v)||1))
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const vector=(buffer,j)=>[buffer[j],buffer[j+1],buffer[j+2]]
function components(base,group,part){
 let map=charts.get(base)
 if(!map){
   const data=base.static
   map=new Map()
   for(let i=data[1];i<data.length;i+=16){
     if(data[i+11]>=0)continue
     const id=data[i+15]*4096-data[i+11]
     if(!map.has(id))map.set(id,[])
     map.get(id).push(i)
   }
   charts.set(base,map)
 }
 return map.get(group*4096+part)??[]
}
function contact(base,[group,part,u,v,z]){
 const {static:mesh,dynamic:verts}=base
 let best=-.00001,result
 for(const i of components(base,group,part)){
   if(mesh[i+7])return {i,radial:[u,v,z]}
   const a=8*mesh[i+8],b=8*mesh[i+9],c=8*mesh[i+10]
   const x=u-verts[a+3],y=v-verts[a+7]
   const bx=verts[b+3]-verts[a+3],by=verts[b+7]-verts[a+7]
   const cx=verts[c+3]-verts[a+3],cy=verts[c+7]-verts[a+7]
   const det=bx*cy-by*cx
   if(!det)continue
   const r=(x*cy-y*cx)/det,s=(y*bx-x*by)/det,t=1-r-s
   const score=Math.min(r,s,t)
   if(score<=best)continue
   best=score
   result={i,vertices:[a,b,c],weights:[t,r,s]}
   if(score>=0)break
 }
 return result
}
function surface(mesh,{i,radial,vertices,weights}){
 if(radial){
   const low=vector(mesh.static,i),high=vector(mesh.static,i+4)
   const radii=high.map((x,j)=>(x-low[j])*.5)
   const point=radii.map((r,j)=>low[j]+r*(1+radial[j]))
   const n=unit(radial.map((v,j)=>v/radii[j]))
   // Pollen ellipsoids retain their world-space principal axes.
   return {point,n,local:radii.map((r,j)=>r*radial[j])}
 }
 const interpolate=(w,offset=0)=>[0,1,2].map(j=>
   vertices.reduce((v,k,idx)=>v+w[idx]*mesh.dynamic[k+offset+j],0))
 const point=interpolate(weights),n=unit(interpolate(weights,4))
 return {point,n}
}
// Use a common dominant plane, even as the subject changes orientation.
export function chartAxes(n){
 const k=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)))
 return [k===0?[0,0,1]:[1,0,0],k===1?[0,0,1]:[0,1,0]]
}
export function plantContact(study,part,restOnly=false){
 const base=subjectBase(study),at=contact(base,part)
 if(!at)return null
 const rest=surface(base,at)
 if(restOnly)return rest
 const mesh=buildSubject(study)
 const {point,n}=surface(mesh,at)
 const axes=chartAxes(rest.n)
 if(at.radial){
   const [a,b]=axes
   return {point,n,a,b,axes,metres:axes.map(axis=>dot(axis,rest.local))}
 }
 // Gradients of barycentric coordinates are the dual of the posed
 // triangle. Apply the fixed metric UV of the source patch to both.
 const [g,i,u,v]=part,k=plantIndex(base.static,g,i)
 const tx=base.static[k+2],ty=base.static[k+3]
 const [x,y,z]=at.vertices,t=mesh.dynamic
 const edge=j=>[0,1,2].map(l=>t[j+l]-t[x+l])
 const e=edge(y),f=edge(z),w=cross(e,f),d=dot(w,w)
 if(d<1.e-32)return null
 const b1=cross(f,w),b2=cross(w,e)
 const gradient=(j,length)=>b1.map((a,i)=>(a*(t[y+j]-t[x+j])+b2[i]*(t[z+j]-t[x+j]))*length/d)
 return {point,n,a:gradient(3,tx),b:gradient(7,ty),axes,metres:[u*tx,v*ty]}
}
