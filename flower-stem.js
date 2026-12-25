import {rng} from './world.js?v=21db25e10399'
import {digest} from './continuum.js?v=21db25e10399'

// Centres, radii, pitch and yaw for the three heads in a linked planting.
// The last number is its distant pigment sample.
export const blooms=[
 [[-.026,.008,0],.070,.27,.31,.39],
 [[.112,-.034,.093],.061,.51,-.62,.08],
 [[-.153,-.076,.04],.071,.73,.17,.80]
]
export const linkedRadius=[.00262,.00033]
export const stemNodes=(p,yaw,linked)=>Array.from({length:6},(_,j)=>{
 const shift=stemOffset(j,p[1],yaw,linked)
 return p.map((x,i)=>x+shift[i])
})
export function seedStem(out,start,offset){
 for(let j=0;j<5;j++)for(let k=0;k<3;k++)out[start+j*3+k]+=offset[k]*(1-j/5)**2
}
// Distances are metres in the flower's frame, measured from its head.
// Linked stems sink 24 mm below their bed. The study's datum lies 8 mm
// above the first head's origin, which is one metre above the soil.
const stemOffset=(j,y,yaw,linked)=>[
 j?.022*Math.sin(j*.84+yaw):0,linked?(-1.016-y)*j/5:-j*.071,.019*j
]
export function stemLeaves(root,tag,head){
 // Keep this stream independent of pollen count and worker residency.
 const rand=rng(digest(root,tag,'leaf',head)),phase=rand()*2*Math.PI
 return Array.from({length:6},(_,j)=>{
   const level=.98+j*.718+.19*rand(),link=Math.floor(level)
   const size=.67+.37*Math.sin(.46*j)
   return {link,t:level-link,az:phase+2.39996*j+.27*(rand()-.5),
     reach:size*(.137+.052*rand()),breadth:size*(.019+.014*rand()),
     rise:.29+.38*rand(),curl:.12+.32*rand(),roll:1.12*(rand()-.5),
     lean:.29*(rand()-.5),tone:.22+.57*rand()}
 })
}
export function leafSurface(p,{link,t,az,reach,breadth,rise,curl,roll,lean}){
 const k=3*link,x=p[k]+(p[k+3]-p[k])*t,y=p[k+1]+(p[k+4]-p[k+1])*t,z=p[k+2]+(p[k+5]-p[k+2])*t
 const a=Math.sin(az),b=Math.cos(az)
 return (u,v)=>{
   const s=u*2-1
   const radius=breadth*(.021+.97*Math.pow(Math.max(0,Math.sin(v*Math.PI)),.87)*(.66+.67*v))
   const w=radius*s,r=reach*v,lateral=w+lean*r*v
   const fold=.28*s*s*radius+w*roll*v+.001*s*Math.sin(v*11+2*s)*Math.sin(v*Math.PI)
   return [x+a*r-b*lateral,y+r*(rise-curl*v)+fold,z+b*r+a*lateral]
 }
}

// Analytic sections through the constrained centreline. Each segment still
// owns its material chart. Neighbours evaluate the same section at the joint
// and the closing vertex repeats the first exactly, even under deformation.
const tau=2*Math.PI
const angles=Array.from({length:7},(_,i)=>tau*(i%6)/6)
const C=angles.map(Math.cos),S=angles.map(Math.sin)
function section(p,k,j){
 return axes(p,k+3*Math.max(j-1,0),k+3*Math.min(j+1,5))
}
function axes(p,a,b){
 const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
 const h=Math.sqrt(x*x+y*y),l=Math.sqrt(h*h+z*z)||1
 const u=h?y/h:-1,v=h?-x/h:0
 // e0 = cross(tangent,Z), e1 = cross(tangent,e0).
 return [u,v,-z*v/l,z*u/l,-h/l,x/l,y/l,z/l]
}
export function stemSurface(p,radius,j){
 const a=section(p,0,j),b=section(p,0,j+1)
 function point(u,j,[x,y,i,h,z]){
   if(u===1)u=0
   const r=radius[0]+radius[1]*j,c=r*Math.cos(u*tau),s=r*Math.sin(u*tau)
   return [p[j*3]+x*c+i*s,p[j*3+1]+y*c+h*s,p[j*3+2]+z*s]
 }
 return (u,v)=>{
   const start=point(u,j,a),end=point(u,j+1,b)
   return start.map((x,k)=>x+(end[k]-x)*v)
 }
}
export function poseStem(f,p,k,out,stride){
 for(let j=0;j<=5;j++){
   const [u,v,i,h,w]=section(p,k,j),r=f.radiusProfile[0]+j*f.radiusProfile[1]
   const l=k+3*j,x=p[l],y=p[l+1],z=p[l+2]
   let d=(f.tube/4+14*Math.max(2*j-1,0))*stride
   for(let n=0;n<7;n++){
     const a=C[n]*u+S[n]*i,b=C[n]*v+S[n]*h,c=S[n]*w
     out[d]=x+r*a;out[d+1]=y+r*b;out[d+2]=z+r*c
     out[d+stride]=a;out[d+stride+1]=b;out[d+stride+2]=c
     if(j&&j<5){
       const e=d+14*stride
       out[e]=out[d];out[e+1]=out[d+1];out[e+2]=out[d+2]
       out[e+stride]=a;out[e+stride+1]=b;out[e+stride+2]=c
     }
     d+=2*stride
   }
 }
}
// Transport each attachment in its own internode's frame. Applying
// the same orthonormal transform to positions and normals preserves
// the blade's surface area, including in a compressed multi-bed packet.
export function poseLeaves(f,p,rest,k,v,out,stride){
 for(const {link,t,start,end} of f.leaves){
   const j=k+link*3
   const u=axes(rest,j,j+3),w=axes(p,j,j+3)
   const a=rest[j]+(rest[j+3]-rest[j])*t,b=rest[j+1]+(rest[j+4]-rest[j+1])*t,c=rest[j+2]+(rest[j+5]-rest[j+2])*t
   const x=p[j]+(p[j+3]-p[j])*t,y=p[j+1]+(p[j+4]-p[j+1])*t,z=p[j+2]+(p[j+5]-p[j+2])*t
   for(let i=start,d=start/4*stride;i<end;i+=4,d+=stride){
     const normal=i&4
     const X=v[i]-(normal?0:a),Y=v[i+1]-(normal?0:b),Z=v[i+2]-(normal?0:c)
     const l=u[0]*X+u[1]*Y,m=u[2]*X+u[3]*Y+u[4]*Z,n=u[5]*X+u[6]*Y+u[7]*Z
     out[d]=(normal?0:x)+w[0]*l+w[2]*m+w[5]*n
     out[d+1]=(normal?0:y)+w[1]*l+w[3]*m+w[6]*n
     out[d+2]=(normal?0:z)+w[4]*m+w[7]*n
   }
 }
}

// Coarse ellipsoids join the same blade endpoints while the worker
// constructs its full chart. Cache the two rest vertices per leaf,
// never a posed frame or a camera-dependent choice of anatomy.
const sprouts=new Map()
export function stemProxy(root,tag,i){
 const key=root+'/'+tag+'/'+i
 if(sprouts.has(key))return sprouts.get(key)
 const [centre,,,yaw]=blooms[i],rest=Float32Array.from(stemNodes(centre,yaw,true).flat())
 const tips=new Float32Array(6*16)
 const leaves=stemLeaves(root,tag,i).map((leaf,j)=>{
   const blade=leafSurface(rest,leaf),start=j*16
   tips.set(blade(.5,0),start)
   tips.set(blade(.5,1),start+8)
   return {...leaf,start,end:start+16}
 })
 const sprout={rest,leaves,tips}
 if(sprouts.size>=96)sprouts.delete(sprouts.keys().next().value)
 sprouts.set(key,sprout)
 return sprout
}
export function stemPose(sprout,offset){
 const p=sprout.rest.slice(),tips=new Float32Array(sprout.tips.length)
 seedStem(p,0,offset)
 poseLeaves(sprout,p,sprout.rest,0,sprout.tips,tips,4)
 return {p,tips}
}
