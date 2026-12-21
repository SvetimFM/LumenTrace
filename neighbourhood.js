// Extend the six bundled surveys with procedural, unmeasured parcels.
// Their bearing comes from the measured road network. They share the
// district BVH and its roof, glass, wetting, shadow and emission models.
// Work is bounded by the catchment of the bundled charts. Never apply
// these inferences on top of a streamed survey or a private pin.
import {rng} from './world.js?v=5e3975753feb'
import {lotSeed} from './architecture.js?v=5e3975753feb'
import {inside,spots} from './mapdata.js?v=5e3975753feb'

const cache=new WeakMap()
const {hypot,sin,cos,atan2,min,max}=Math
const reach=2300
function streetAngle(roads){
 let x=0,z=0
 for(const [width,p] of roads)for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],a=4*atan2(-dz,dx)
   const w=min(14,width)*min(135,hypot(dx,dz))
   x+=w*cos(a);z+=w*sin(a)
 }
 return atan2(z,x)/4
}
function bounds([,p]){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
 for(let i=0;i<p.length;i+=2){
   x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])
 }
 return {x,z,X,Z,p}
}
function parcels(s,g){
 if(g.field||g.ground||g.synthetic||!spots.some(q=>q[1]===s.key)||g.buildings.length<100)return []
 const old=cache.get(g)
 if(old?.seed===s.seed)return old.lots
 const water=g.water.map(bounds)
 const blocks=g.buildings.map(bounds).filter(b=>max(-b.x,b.X,-b.z,b.Z)>271)
 function occupied(x,z,r){
   return water.some(b=>x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r&&
     (inside(x,z,b.p)||inside(x-r,z,b.p)||inside(x+r,z,b.p)||inside(x,z-r,b.p)||inside(x,z+r,b.p)))||
     max(Math.abs(x),Math.abs(z))<775&&blocks.some(b=>x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r)
 }
 const lots=[]
 const a=streetAngle(g.roads),c=cos(a),b=sin(a)
 const pitch=99
 const span=Math.ceil(reach/pitch)
 const edge=(n,t)=>(n+.5)*pitch+21*(rng(lotSeed(s.seed,n,t,510))()-.5)
 const roads=[]
 // Share each right of way between both rows. Coalesce consecutive
 // segments before BVH construction and keep measured waterways clear.
 for(let t=0;t<2;t++)for(let i=-span;i<span;i++){
   const along=edge(i,t)
   let start
   for(let j=-span;j<=span+1;j++){
     const left=edge(j-1,1-t),right=edge(j,1-t)
     const m=(left+right)*.5,u=t?m:along,v=t?along:m
     const x=u*c+v*b,z=v*c-u*b
     const run=j<=span&&hypot(u,v)<reach&&max(Math.abs(x),Math.abs(z))>475&&!occupied(x,z,43)
     if(run){start??=left;continue}
     if(start==null)continue
     const mid=.5*(start+left),r=t?mid:along,q=t?along:mid
     const w=i%4===0?6.3:3.6
     roads.push([r*c+q*b,.02+t*.003,q*c-r*b,3,w,.009,(left-start)*.5,a+t*Math.PI/2,.36,2*w])
     start=null
   }
 }
 lots.push(...roads)
 for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
   const d=hypot(i,j)*pitch
   if(d>reach||d<290)continue
   const random=rng(lotSeed(s.seed,i,j,309))
   const outer=d/reach
   // A whole block can be a courtyard. Density falls gradually outwards.
   if(random()<.018+.16*outer*outer)continue
   const splitX=random()>.54?2:1,splitZ=random()>.43?2:1
   const left=edge(i-1,0),back=edge(j-1,1)
   const stepX=(edge(i,0)-left-16)/splitX,stepZ=(edge(j,1)-back-16)/splitZ
   const roof=8+random()**1.65*49*(1-.81*outer)
   for(let l=0;l<splitX;l++)for(let k=0;k<splitZ;k++){
     const w=stepX*(.31+.17*random()),length=stepZ*(.33+.15*random())
     const u=left+8+(l+.5)*stepX+(stepX-2*w)*(random()-.5)
     const v=back+8+(k+.5)*stepZ+(stepZ-2*length)*(random()-.5)
     const x=u*c+v*b,z=v*c-u*b,r=hypot(w,length)
     const h=(s.region===2?10:roof)*(.67+.74*random())+(random()>.92?random()**2*54*(1-outer):0)
     const tone=.065+.89*Math.sqrt(random()),theme=Math.floor(random()*7)
     if(max(Math.abs(x),Math.abs(z))<314+r||occupied(x,z,.82*r))continue
     lots.push([x,h/2,z,1,w,h/2,length,a,tone,theme,s.region])
     const roofKey=rng(lotSeed(s.seed,i*2+l,j*2+k,37))
     if(roofKey()>.40&&d<1430){
       const ox=w*(.6*roofKey()-.3),oz=length*(.6*roofKey()-.3)
       const cap=1.2+roofKey()**3*6
       lots.push([x+ox*c+oz*b,h+cap,z+oz*c-ox*b,1,w*(.18+.43*roofKey()),cap,length*(.26+.38*roofKey()),a,tone*.68,theme,s.region])
     }
   }
 }
 cache.set(g,{seed:s.seed,lots})
 return lots
}
export function neighbourhood(A,box,s,g){
 const lots=parcels(s,g)
 for(const lot of lots)box(A,...lot)
 return lots.length
}
