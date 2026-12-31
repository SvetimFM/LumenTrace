// A body pushing against the stream affects animals below the surface.
// Sample the displaced volume where the buoyancy solver found it. All
// inputs to the rigid body were read before this measurement. The
// fish cannot return a new wake to that hull until the next tick.
import {waterBase} from './water.js?v=a24778a34563'
import {EGG,BALL,squaredAxes} from './pieces.js?v=a24778a34563'
import {TICK,tickOf} from './throw.js?v=a24778a34563'
const {cbrt,PI,ceil,floor,min,max,sin,cos,sqrt}=Math
// The pressure field changes at the animal rate. A sample taken
// during tick 5n + 1 is available at the start of tick 5n + 2.
const tracks=new WeakMap(),step=5,hz=1/(TICK*step)
// Leaves need the past velocity field for one complete descent.
export const leafSpan=24
export const carriesLeaves=r=>r.what==='shape:gravel'&&r.does?.planted&&r.does.leafDrift
export const hullsOf=s=>s.made&&tracks.get(s.made)
export function hullsAt(tape,time){
 if(!tape)return
 const turn=floor((time-2*TICK)*hz+1e-7)
 const frame=tape.frames[turn%tape.frames.length]
 return frame?.turn===turn?frame.body:null
}

// An edit can replace the array of things between physics ticks.
// The previous boundary still holds at the instant of release.
export function carryHulls(from,s){
 if(from)tracks.set(s.made,from)
}
export function waterline(span,s){
 const pools=s.made.filter(r=>r.does?.shoal).map(({at:[x,,z],does})=>({x,z,y:waterBase(s,x,z),r:Math.max(.1,+does.roam||1)+.6}))
 const tape={pools,solid:new Array(ceil(span/TICK)+5),frames:new Array(ceil(span*hz)+2),first:Infinity,last:-Infinity}
 const reaches=s.made.filter(carriesLeaves).map(r=>r.at)
 if(reaches.length){tape.reaches=reaches;tape.cuts=new Array(ceil((leafSpan+1)/TICK)+2)}
 function sample(k,b,x,y,z,volume,u,v,w,surface){
   if(b.disc||b.kinematic||!b.tag)return
   if(tape.cuts&&surface)cut(tape,k,b,surface)
   if(k%step!==1)return
   // Equivalent submerged sphere. Its potential is measured relative
   // to the incident water, at the wet centroid including hull roll.
   const turn=(k-1)/step,slot=turn%tape.frames.length
   let f=tape.frames[slot]
   if(f?.turn!==turn){
     f=tape.frames[slot]={turn,body:[]}
     tape.first=min(tape.first,(k+1)*TICK)
     tape.last=max(tape.last,k+1)
   }
   const cube=3*volume/(4*PI)
   f.body.push(x,y,z,.5*cube,cbrt(cube),u,v,w,b.tag)
 }
 return {sample,finish(k,b){if(pools.length)envelope(k,tape,b)},attach(s){tracks.set(s.made,tape)}}
}

// Intersection of an ellipsoid with the local water plane.
// If A is the squared-axis matrix, n the plane normal, v=A n,
// h=n·v and d the plane offset from the centre, the cut is centred
// at d v/h. Project (1-d²/h)(A-v vᵀ/h) onto x,z to get its ellipse.
const axes=new Float64Array(6)
export function waterCut(p,b,w,out){
 if(p.kind!==EGG&&p.kind!==BALL)return
 squaredAxes(p,axes)
 const [a,c,f,d,e,g]=axes,dx=w.dx??0,dz=w.dz??0
 const X=d-dx*a-dz*g,Y=c-dx*d-dz*e,Z=e-dx*g-dz*f
 const h=Y-dx*X-dz*Z,y=w.height+dx*(p.cx-b.x)+dz*(p.cz-b.z)-p.cy
 if(!(h>y*y))return
 const fraction=1-y*y/h
 const A=fraction*(a-X*X/h),B=fraction*(g-X*Z/h),C=fraction*(f-Z*Z/h)
 const determinant=A*C-B*B
 if(determinant>1e-16)out.push(p.cx+X*y/h,p.cz+Z*y/h,C/determinant,-B/determinant,A/determinant,sqrt(A+C))
}
function cut(tape,k,b,w){
 if(!tape.reaches.some(a=>(a[0]-b.x)**2+(a[2]-b.z)**2<(b.far+18)**2))return
 const slot=k%tape.cuts.length
 let f=tape.cuts[slot]
 if(f?.k!==k)tape.cuts[slot]=f={k,parts:[]}
 for(const p of b.pieces)waterCut(p,b,w,f.parts)
 if(!f.parts.length)return
 tape.first=min(tape.first,(k+1)*TICK);tape.last=max(tape.last,k+1)
}
// The solver samples before advancing. The first available pose
// at time t is the one from the last completely simulated tick.
export function cutsAt(tape,time){
 if(!tape?.cuts)return
 const k=tickOf(time)-1,f=tape.cuts[k%tape.cuts.length]
 if(f?.k===k)return f.parts
}

// The first newly available boundary sample. A re-simulation or
// switching to another take can replace every sample since immersion.
export function changedHulls(b,tape){
 const last=tape?.last??-Infinity
 if(tape===b.tape&&last===b.lastHull)return Infinity
 const time=b.tape===tape&&Number.isFinite(b.lastHull)?
   (b.lastHull+1)*TICK:min(b.tape?.first??Infinity,tape?.first??Infinity)
 b.tape=tape;b.lastHull=last
 return time
}

// A pressure dipole is useful in the open water. Close to the hull
// use the moving collision surfaces instead. Save only the wet parts,
// at the rigid clock, so an impact cannot cross a small fish between
// two of its own steps. All positions are in the same district frame.
const unit=[1,0,0,0,1,0,0,0,1]
function envelope(k,tape,b){
 if(b.disc||b.kinematic||!b.tag||!b.wet||b.asleep)return
 // There are no fish outside their home pools.
 const pool=tape.pools.find(q=>(q.x-b.x)**2+(q.z-b.z)**2<(q.r+b.far)**2)
 if(!pool)return
 const slot=k%tape.solid.length
 let f=tape.solid[slot]
 for(const p of b.pieces){
   if((p.kind!==BALL&&p.kind!==EGG)||p.box[1]>pool.y-.014)continue
   if(f?.k!==k){
     f=tape.solid[slot]={k,parts:[]}
     tape.first=min(tape.first,k*TICK);tape.last=max(tape.last,k)
   }
   const size=p.kind===EGG?p.size:[p.r,p.r,p.r]
   const x=p.cx-b.x,y=p.cy-b.y,z=p.cz-b.z
   const [u,v,w]=b.v,[a,c,d]=b.w
   f.parts.push({m:p.kind===EGG?Array.from(p.m):unit,size,r:max(...size),
     x:p.cx,y:p.cy,z:p.cz,u:u+c*z-d*y,v:v+d*x-a*z,w:w+a*y-c*x})
 }
}

export function shellAt(tape,time){
 if(!tape)return
 const k=tickOf(time),f=tape.solid[k%tape.solid.length]
 if(f?.k===k)return {parts:f.parts,dt:max(0,time-k*TICK)}
}

// Project a row of overlapping ball sections along the swimmer out
// of the wet ellipsoid in its own frame. The tangent plane of a
// convex level surface gives a conservative separating translation.
export function slideUnder(h,p,j,L){
 let moved=0
 for(const q of h.parts){
   const X=q.x+h.dt*q.u,Y=q.y+h.dt*q.v,Z=q.z+h.dt*q.w
   if((p[j]-X)**2+(p[j+1]-Y)**2+(p[j+2]-Z)**2>(q.r+.54*L+.01)**2)continue
   const m=q.m,[x,y,z]=q.size
   const a=p[j+6],b=p[j+7],dx=sin(a)*cos(b),dy=sin(b),dz=cos(a)*cos(b)
   for(let i=-3;i<=4;i++){
     const f=i*.1*L,r=(.122-.0032*i*i)*L+.003
     const u=p[j]+f*dx-X,v=p[j+1]+f*dy-Y,w=p[j+2]+f*dz-Z
     const A=m[0]*u+m[1]*v+m[2]*w,B=m[3]*u+m[4]*v+m[5]*w,C=m[6]*u+m[7]*v+m[8]*w
     const l=A/((x+r)**2),g=B/((y+r)**2),n=C/((z+r)**2)
     const d2=l*A+g*B+n*C
     if(d2>=1)continue
     const U=m[0]*l+m[3]*g+m[6]*n,V=m[1]*l+m[4]*g+m[7]*n,W=m[2]*l+m[5]*g+m[8]*n
     const scale=(sqrt(d2)-d2)/max(1e-14,U*U+V*V+W*W)
     if(d2<1e-10){p[j+1]-=q.r+r;moved=max(moved,q.r+r);continue}
     p[j]+=U*scale;p[j+1]+=V*scale;p[j+2]+=W*scale
     moved=max(moved,scale*sqrt(U*U+V*V+W*W))
   }
 }
 return moved
}
