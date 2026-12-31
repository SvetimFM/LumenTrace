// A shear layer that can be evaluated at any exposure time. A parcel
// moves along a streamline for two reaches, spinning up and dying away.
// Integrating the local width before advancing along z preserves the
// travel time through narrow and wide sections. Positions stay continuous
// when the centreline turns and under a change of map origin.
import {wakeAt,wakeSources} from './post-wake.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {sectionAt,currentAt,diversion} from './runoff.js?v=a24778a34563'
const {abs,min,max,floor,sqrt,exp}=Math
export const EDDY=5,PILE=7
const g=9.81,tracks=new WeakMap()
function reach(q,i,time){
 let rows=tracks.get(q)
 if(!rows){rows=new Map();tracks.set(q,rows)}
 let row=rows.get(i)
 if(!row){
   const start=q.start+4*i
   const a=sectionAt(q,start),b=sectionAt(q,start+4),c=sectionAt(q,start+8)
   if(!a||!b||!c)return []
   const first=2*(a.r+b.r),total=first+2*(b.r+c.r),rate=.75*q.flux/(q.depth*total)
   row={start,first,total,list:[],time:null}
   rows.set(i,row)
   for(let j=0;j<16;j++){
     const draw=k=>lotSeed(q.seed,start+q.oz,j,715+k)/4294967296
     const lane=1.58*((j+draw(0))/16-.5)
     // The faster core shears past each bank in opposite directions.
     const sign=lane*(draw(1)>.19?1:-1)>0?-1:1
     row.list.push({lane,sign,cycles:rate*(1-lane*lane),phase:draw(2),
       scale:.42+.56*draw(3),gain:.57+.66*draw(4)})
   }
   row.r=a.r;row.mid=b.r
   row.left=(b.r-a.r)*.25;row.right=(c.r-b.r)*.25
 }
 if(time!==row.time){
   row.time=time
   for(const p of row.list){
     const t=p.cycles*time+p.phase,f=t-floor(t),s=f*row.total
     const next=s>=row.first,d=next?s-row.first:s
     const r=next?row.mid:row.r,v=next?row.right:row.left
     const z=row.start+(next?4:0)+2*d/(r+sqrt(r*r+2*v*d))
     const a=sectionAt(q,z),side=abs(p.lane)
     const width=p.scale*min(.7,.88*q.depth,.58*a.r*(1-side))
     const speed=.75*q.flux/(a.r*q.depth)
     // Smooth onset and decay keep the height and velocity continuous
     // when an old parcel disappears and a new one enters upstream.
     const age=4*f*(1-f),spin=age*age*min(1.05,speed*p.gain*(.42+side))
     p.x=a.x+p.lane*a.r;p.z=z;p.radius=width
     p.omega=p.sign*spin/width;p.slope=p.omega*p.omega/g
   }
 }
 return row.list
}

// Bernoulli head for the locally uniform part of the channel current.
// Radial speed is scaled by f and tangential speed by h. Differentiate
// both, including the taper, to get the slopes used in contact.wgsl.
export function postHead(w,{p,u,v,s,f,k,dd},radius=0){
 const h=f+s*k,dot=u*p.vx+v*p.vz,n=dot*dot/s,side=p.U-n
 const a=h*h-f*f,b=a*dot/s
 const slope=h*(k-4*p.A*dd)*side-f*k*n-a*n/s
 const gain=p.force*p.A/(p.A+radius*radius)
 w.height+=gain*((1-h*h)*p.U+a*n)
 w.dx+=2*gain*(slope*u+b*p.vx);w.dz+=2*gain*(slope*v+b*p.vz)
}

// A compact axisymmetric swirl. The speed is Ω r (1-r²/R²)² inside R.
// It is divergence-free, with zero flux across any complete transect.
// In radial pressure balance dh/dr = speed² / (gr). Integrating inward
// from the undisturbed edge gives the dimple sampled by the hull. The
// same derivative bends the reflected image in optics/contact.wgsl.
export function swirl(w,p,x,z,depth,radius,site){
 if(site?.solid)return
 const u=x-p.x,v=z-p.z,r=p.radius
 if((abs(u)>=r||abs(v)>=r)&&(!site||abs(site.p.x-p.x)>=r||abs(site.p.z-p.z)>=r))return
 const f=max(0,1-(u*u+v*v)/(r*r))
 let c=0
 if(site){
   const X=site.p.x-p.x,Z=site.p.z-p.z
   c=max(0,1-(X*X+Z*Z)/(r*r))
 }
 if(!f&&!c)return
 const gain=exp(-max(0,depth)/r)*r*r/(r*r+radius*radius)
 const turn=gain*f*f*p.omega
 const spin=gain*f*(3*f-2)*p.omega
 if(site){
   // Integral of the compact swirl from the post centre to this point.
   const d=site.k*gain*r*r*p.omega*(c*c*c-f*f*f)/6
   if(w.spin!=null){
     const delta=gain*r*r*p.omega*(c*c*c-f*f*f)/6
     w.spin+=site.f*spin+site.k*(site.u*u+site.v*v)*turn+(2*site.p.A*site.dd-site.k)*delta
   }
   w.vx-=site.f*turn*v+site.v*d;w.vz+=site.f*turn*u+site.u*d
 }else{
   w.vx-=turn*v;w.vz+=turn*u
   if(w.spin!=null)w.spin+=spin
 }
 const slope=gain*f*f*f*f*p.slope
 w.height-=.1*r*r*f*slope;w.dx+=slope*u;w.dz+=slope*v
}
// Rooted plants and fish also see the impulses stored in their
// replay. Pass the same wall correction to both kinds of vortex.
export function submergedFlow(q,x,z,time,depth,radius,cells,level,rotating=false){
 const site=q?.posts?diversion(q,x,z)??null:null
 const w=surfaceFlow(q,x,z,time,depth,radius,site,rotating)??{vx:0,vz:0,dx:0,dz:0,height:0}
 if(rotating)w.spin??=0
 for(const p of cells)if(abs(p.y-level)<.08)swirl(w,p,x,z,depth,radius,site)
 return w
}

export function surfaceFlow(q,x,z,time,depth=0,radius=0,site=q?.posts?diversion(q,x,z)??null:null,rotating=false){
 const w=currentAt(q,x,z,depth,site,rotating)
 if(!w)return null
 w.height=w.dx=w.dz=0
 if(site)postHead(w,site,radius)
 // A vortex whose support contains only the post centre still
 // contributes to the streamfunction difference.
 const low=site?min(z,site.p.z):z,high=site?max(z,site.p.z):z
 const lo=max(0,floor((low-q.start-.7)/4)-1),hi=floor((high-q.start+.7)/4)
 for(let i=lo;i<=hi;i++)for(const p of reach(q.base??q,i,time))swirl(w,p,x,z,depth,radius,site)
 if(q.posts)for(const p of wakeSources(q.posts,x,z)){
   if(!(p.U>1e-10))continue
   const range=24*p.a
   if((abs(x-p.x)>range||abs(z-p.z)>range)&&
      (!site||abs(site.p.x-p.x)>range||abs(site.p.z-p.z)>range))continue
   const wake=wakeAt(q,p,time,surfaceFlow)
   if((x<wake.minX||x>wake.maxX||z<wake.minZ||z>wake.maxZ)&&
      (!site||site.p.x<wake.minX||site.p.x>wake.maxX||site.p.z<wake.minZ||site.p.z>wake.maxZ))continue
   for(let j=0;j<wake.used;j++)swirl(w,wake.list[j],x,z,depth,radius,site)
 }
 return w
}

export function eddies(q,time,eye,emit){
 if(!q||eye[1]>80)return
 const d=68,lo=max(0,floor((eye[2]-d-q.start)/4)-1),hi=floor((eye[2]+d-q.start)/4)
 if(q.posts)for(const p of q.posts){
   if((p.x-eye[0])**2+(p.z-eye[2])**2<(d+p.reach)**2)
     emit(p.x,.004,p.z,p.vx,p.vz,p.A,p.rate,p.reach,p.U,0,p.force,PILE,p)
 }
 if(q.posts)for(const post of q.posts){
   const dx=post.x-eye[0],dz=post.z-eye[2]
   if(!(post.U>1e-10)||dx*dx+dz*dz>(d+24*post.a)**2)continue
   const wake=wakeAt(q,post,time,surfaceFlow)
   for(let i=0;i<wake.used;i++){
     const p=wake.list[i]
     const gain=min(1,3*(1-((p.x-eye[0])**2+(p.z-eye[2])**2+eye[1]**2)/(d*d)))
     if(gain>0)emit(p.x,.004,p.z,0,0,0,0,p.radius,0,0,p.slope*gain,EDDY,p)
   }
 }
 for(let i=lo;i<=hi;i++)for(const p of reach(q.base??q,i,time)){
   const distance=(p.x-eye[0])**2+(p.z-eye[2])**2+eye[1]**2
   const gain=min(1,3*(1-distance/(d*d)))
   if(gain>0)emit(p.x,.004,p.z,0,0,0,0,p.radius,0,0,p.slope*gain,EDDY,p)
 }
}
