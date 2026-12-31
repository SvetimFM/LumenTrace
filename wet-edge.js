// Cut a moving ellipsoid at the plane of the reflecting surface. In the
// inverse image of the unit ball let Q = R diag(a²,b²,c²) Rᵀ. The centre
// of the section shifts by h Q·y / Qyy. The x,z block of Q⁻¹ gives the
// ellipse, and the y row gives the contact slope all around its edge.
import {frameOf,frameFrom,moveSolid} from './solids.js?v=a24778a34563'
import {live,shapeOf,falls} from './made.js?v=a24778a34563'
import {waterBase,waterChart,basinFloor} from './water.js?v=a24778a34563'
import {surfaceFlow} from './eddies.js?v=a24778a34563'

export const RIM=4
const {max,sqrt}=Math
export function section(q,y){
 const [x,cy,z,,a,b,c]=q,h=y-cy
 if(!(a>0&&b>0&&c>0))return
 const m=frameOf(q)
 const l=a*a*m[1],j=b*b*m[4],k=c*c*m[7],yy=l*m[1]+j*m[4]+k*m[7]
 if(h*h>=yy)return
 const t=h/yy,f=1-h*t
 const dx=t*(l*m[0]+j*m[3]+k*m[6]),dz=t*(l*m[2]+j*m[5]+k*m[8])
 const at=(i,r)=>(m[i]*m[r]/(a*a)+m[3+i]*m[3+r]/(b*b)+m[6+i]*m[6+r]/(c*c))/f
 return {x:x+dx,y,z:z+dz,xx:at(0,0),xz:at(0,2),zz:at(2,2),xy:at(0,1),yz:at(1,2),
   lift:t/f,r:max(a,b,c)*sqrt(f)}
}

export function waterlines(s,emit){
 for(const r of s.made){
   if(!r.does?.float&&!falls(r))continue
   const p=falls(r)?live.get(r.id):null
   if(!p&&!r.does?.float)continue
   const [x,y,z]=p?[p.x,p.y,p.z]:r.at
   if((x-s.target[0])**2+(z-s.target[2])**2>24*24||basinFloor(s,x,z)===null)continue
   const level=waterBase(s,x,z),m=p?.m??frameFrom(...r.turn)
   const stream=s.field&&surfaceFlow(waterChart(s)?.current,x,z,s.time)
   const vx=(p?.vx??0)-(stream?.vx??0),vz=(p?.vz??0)-(stream?.vz??0)
   const scale=typeof r.size==='number'?r.size:1
   // Only the hull. The high-detail moulding is below the scale of
   // the buoyancy pieces and often overlaps the same surface.
   for(const a of shapeOf(r,0)?.solids??[]){
     if(a[3]!==9)continue
     const q=[...a]
     if(scale!==1)for(const i of [0,1,2,4,5,6])q[i]*=scale
     const c=section(moveSolid(q,0,m,x,y,z),level)
     if(!c||c.r<.001||c.r>4)continue
     emit(c.x,level,c.z,c.xx,c.xz,c.xy,c.zz,2*c.r+.024,vx,vz,c.lift,RIM,c)
   }
 }
}
