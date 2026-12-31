// Air already present in the incoming surface layer and bubbles
// left by falling spray. No profile is attached to a post or a bend.
// Their distribution comes from advecting material packets.
import {lotSeed} from './architecture.js?v=a24778a34563'
import {sectionAt} from './runoff.js?v=a24778a34563'
import {driftHz as hz,driftHistory,driftPaths,streamLane} from './surface-drift.js?v=a24778a34563'
import {returnPatches,returnSpan} from './spray.js?v=a24778a34563'
const {sin,cos,PI,floor,ceil,sqrt,min,max,exp}=Math
const books=new Map(),span=11,life=span*hz,period=2
const clamp=t=>min(1,max(0,t)),smooth=t=>t*t*(3-2*t)
export const FROTH=8

// A cap is tangent to two earlier ones, at the intersection of
// their circles expanded by its radius. Pick the closest free site,
// allowing long trains as well as compact islands. Solve once on
// admission. Rigid rotation and common shrinkage preserve tangency.
export function capillaryGroup(n,draw){
 const radii=[]
 let sum=0
 for(let i=0;i<n;i++){
   const r=.43+.93*draw(4+i)
   radii.push(r);sum+=r*r
 }
 radii.sort((a,b)=>b-a)
 const group=new Float32Array(3*n),scale=sqrt(n/sum)
 const narrow=1+5*draw(3)**2
 let mass=0,X=0,Z=0
 for(let k=0;k<group.length;k+=3){
   const r=radii[k/3]*scale
   let x=0,z=0,best=Infinity
   if(k===3)x=r+group[2]
   for(let i=0;i<k;i+=3)for(let j=i+3;j<k;j+=3){
     const ax=group[i],az=group[i+1],dx=group[j]-ax,dz=group[j+1]-az
     const d=dx*dx+dz*dz,a=r+group[i+2],b=r+group[j+2]
     const u=(a*a-b*b+d)/(2*d),v=a*a/d-u*u
     if(v<0)continue
     for(let side=-1;side<=1;side+=2){
       const h=side*sqrt(v),px=ax+u*dx-h*dz,pz=az+u*dz+h*dx
       const score=(px-X/mass)**2+narrow*(pz-Z/mass)**2
       if(score>=best)continue
       let clear=true
       for(let t=0;t<k;t+=3)if(t!==i&&t!==j&&
        (px-group[t])**2+(pz-group[t+1])**2<(r+group[t+2])**2-1e-8){clear=false;break}
       if(clear){x=px;z=pz;best=score}
     }
   }
   // A large cap can block a gap between smaller neighbours.
   if(k>3&&best===Infinity){
     for(let i=0;i<k;i+=3)if(group[i]+group[i+2]+r>x){x=group[i]+group[i+2]+r;z=group[i+1]}
   }
   group[k]=x;group[k+1]=z;group[k+2]=r
   X+=x*r*r;Z+=z*r*r;mass+=r*r
 }
 let bound=0
 for(let k=0;k<group.length;k+=3){
   group[k]-=X/mass;group[k+1]-=Z/mass
   bound=max(bound,sqrt(group[k]**2+group[k+1]**2)+group[k+2])
 }
 // 12 bits per coordinate fit exactly in pairs in the 24
 // significant bits of each float in the contact packet. A common
 // angular frame and metric scale are shared by the whole group.
 const packed=new Float32Array(n+ceil(n/2)),gain=2047/bound
 for(let j=0;j<n;j++){
   const x=2048+Math.round(group[3*j]*gain),z=2048+Math.round(group[3*j+1]*gain)
   packed[j]=x+4096*z
   packed[n+(j>>1)]+=Math.round(1024*group[3*j+2])*(j&1?4096:1)
 }
 return {group,bound,packed}
}

function packet(first,ticks,x,z,area,key,free=false){
 const draw=i=>lotSeed(key,927,first,i)/4294967296
 const angle=2*PI*draw(1),n=min(14,max(2,ceil(area*(.7+.7*draw(2))/.000089)))
 const {packed,bound}=capillaryGroup(n,draw)
 const state=new Float64Array(4*(ticks+1))
 state.set([x,z,cos(angle),sin(angle)])
 // Normalised squared radii sum to n. Carry the scale of the
 // whole group separately, in metres, through its lifetime.
 const radius=sqrt(area/(PI*n)),width=bound*radius
 return {first,ticks,state,round:true,done:0,key,free,n,radius,packed,bound,
   length:2*width,width}
}

function incoming(q,seed,j,first){
 const draw=i=>lotSeed(seed,926,j,i)/4294967296
 const z=q.outlet-5.8-.65*draw(1),a=sectionAt(q,z)
 const lane=streamLane(.98*(2*draw(2)-1))
 // The integral of the surface speed across the inlet is flux/depth.
 // Assume a fractional cover of 0.19 percent there. Scale packet area
 // with the amount of water admitted in this time interval.
 const area=min(.0016,.0019*period/hz*q.flux/q.depth)*(.34+1.32*draw(3))
 return packet(first,life,a.x+lane*a.r,z,area,lotSeed(seed,927,j,3))
}

export function surfaceBubbles(s,q,send){
 if(!q||q.outlet==null||q.outlet-q.start<7||!(q.depth>0&&q.flux>0))return
 const b=driftHistory(books,q,s,q.seed,.004,span)
 const end=floor(s.time*hz),paths=[]
 for(let j=floor((end-life)/period);j<=floor(end/period);j++){
   const first=j*period
   if(first+life<=end)continue
   let p=b.paths.get(j)
   if(!p)b.paths.set(j,p=incoming(q,b.seed,j,first))
   paths.push(p)
 }
 // Arrival times and areas are properties of the continuous sheet,
 // independent of the number of visible drops. Only submerged patches
 // in this body of water may supply floating bubbles.
 returnPatches(s,(w,age)=>{
   if(!w.air||w.y!==.004||age>=returnSpan)return
   const first=floor(w.landed*hz),offset=w.landed*hz-first
   const ticks=ceil(offset+returnSpan*hz)
   if(first>end||first+ticks<=end)return
   const id=[w.landed,w.x,w.z,w.air].join(',')
   let p=b.paths.get(id)
   if(!p){
     const key=lotSeed(b.seed,Math.round((w.x+(s.ox||0))*1000),Math.round((w.z+(s.oz||0))*1000),first)
     b.paths.set(id,p=packet(first,ticks,w.x,w.z,min(.003,w.air),key,true))
     p.offset=offset
   }
   paths.push(p)
 })
 driftPaths(b,q,s,paths,(p,x,z,u,v,age)=>{
   const start=smooth(clamp(age/(p.free?.065:.4)))
   const end=smooth(clamp(((p.free?returnSpan:span)-age)/(p.free?.4:2)))
   const survival=start*end*exp(-age/(p.free?1.2:9))
   if(survival>0)send(x,z,u,v,p.radius*sqrt(survival),p,age)
 })
}

export function frothContacts(s,q,emit){
 surfaceBubbles(s,q,(x,z,u,v,r,p)=>{
   // Minimum eye elevation .196 in contact.wgsl. The far edge
   // then reaches (1.25-.75*.981)/.196 < 2.63 base radii, plus
   // the filter out to sqrt(2)*max(radius,.016). Largest first.
   const cover=r*p.bound+max(.060,2.73*r*(p.packed[p.n]&4095)/1024)
   emit(x,.004,z,u,v,0,r*p.bound/2047,cover,p.n,0,r,FROTH,p)
 })
}
