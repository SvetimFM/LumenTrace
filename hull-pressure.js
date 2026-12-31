// Signed hydrostatic response of a tapered hull to compact disturbances.
// The pressure head is the incident water height. With the hull axes
// through the centre, fitting its plane needs just volume and two moments.
// Evaluate all three on the boundary, even for rings far too short to
// sample at the bow and stern. No per-hull grid or retained solver state.
import {area,forward,side,taper} from './waterline.js?v=a24778a34563'
import {legendre} from './quadrature.js?v=a24778a34563'
import {surfaceRings,waterChart,waterImpacts} from './water.js?v=a24778a34563'
import {returnPatches} from './spray.js?v=a24778a34563'
import {stirred} from './stir.js?v=a24778a34563'
import {returnWave} from './wakes.js?v=a24778a34563'
const {abs,atan,atan2,ceil,cos,exp,max,min,sin,sqrt}=Math
const across=legendre(8)


// For a radial pressure h and squared distance s, H(s)=∫₀^√s r h(r) dr.
// For the roll-up of a splash this primitive is an exact polynomial.
export function dimple(p){
 const radius=p.radius,rr=radius*radius,total=-rr*rr*p.slope/120
 return {x:p.x,y:p.y,z:p.z,radius,total,step:radius/2,
   integral:s=>total*(1-max(0,1-s/rr)**6)}
}

// The oscillatory profiles use q²=r²+core, hence q dq=r dr. Integrate
// q h(q) once per packet, from its centre to the rim. A quadratic on
// each small interval gives a continuous cubic primitive in between.
// This table lives for a single pressure query, shared across boats.
export function annulus(p,head){
 const {x,y,z,core,front,width,k,reach}=p
 const base=sqrt(core),start=max(base,2*front-reach)
 const radius=sqrt(max(0,reach*reach-core))
 const n=max(1,ceil((reach-start)*max(2*k,8/width)))
 const delta=(reach-start)/n,terms=new Float64Array(4*n)
 let total=0,a=start*head(start)
 for(let i=0;i<n;i++){
   const mid=start+(i+.5)*delta,end=start+(i+1)*delta
   const b=mid*head(mid),c=end*head(end)
   terms[4*i]=total
   terms[4*i+1]=delta*a
   terms[4*i+2]=delta*(2*b-1.5*a-.5*c)
   terms[4*i+3]=delta*(2/3)*(a-2*b+c)
   total+=delta/6*(a+4*b+c)
   a=c
 }
 const integral=s=>{
   const q=sqrt(s+core)
   if(q>=reach)return total
   if(q<=start)return 0
   const t=(q-start)/delta,i=min(n-1,t|0),f=t-i,j=4*i
   return terms[j]+f*(terms[j+1]+f*(terms[j+2]+f*terms[j+3]))
 }
 return {x,y,z,radius,total,integral,step:min(8/k,.94*width)}
}

// Divergence theorem in the horizontal plane. Relative to the packet,
// div((u,v) H/s) = h and grad H = (u,v) h. Thus an oriented edge
// contributes H dθ to the load and H (dv,-du) to the first moments.
// Subtract the constant H(∞) in the moment integrals. Outside the disk
// both moments vanish and the remaining angle is exact. Split each
// curved side at its widest point so that the bound is monotone.
export function moments(p,u,v,L,B){
 const {radius:R,integral,total,step}=p
 // Width is monotone on either side of the middle of the boat.
 // Bound the entire intersecting strip before touching the contour.
 if(abs(u)>=B+R||abs(v)>=L+R)return null
 const widest=B*(1-taper*(max(0,abs(v)-R)/L)**4)
 if(max(0,abs(u)-widest)**2+max(0,abs(v)-L)**2>=R*R)return null
 if(abs(v)+R<=L&&abs(u)+R<=B*(1-taper*((abs(v)+R)/L)**4)){
   const mass=2*Math.PI*total
   return {mass,roll:u*mass,pitch:v*mass}
 }
 const tip=B*(1-taper)
 let mass=0,roll=0,pitch=0
 function arc(a,b,c,d){
   const x=a-u,y=b-v,z=c-u,w=d-v
   mass+=total*atan2(x*w-y*z,x*z+y*w)
 }
 // A cap runs in u, a flank in v. Their outward normal times
 // arc length is the clockwise quarter-turn of the edge tangent.
 function edge(cap,sign,start,end){
   const centre=cap?u:v
   const value=t=>cap?-sign*L:sign*B*(1-taper*(t/L)**4)
   const a=value(start),b=value(end)
   const left=cap?start:min(a,b),right=cap?end:max(a,b)
   const low=cap?a:start,high=cap?a:end
   if(max(0,left-u,u-right)**2+max(0,low-v,v-high)**2>=R*R){
     if(cap)arc(-sign*tip,a,sign*tip,a)
     else if(sign===1)arc(a,start,b,end)
     else arc(b,end,a,start)
     return
   }
   const lo=max(start,centre-R),hi=min(end,centre+R)
   function outer(i,j){
     if(i===j)return
     const l=sign===1?i:j,h=sign===1?j:i
     if(cap)arc(l,a,h,a)
     else arc(value(l),l,value(h),h)
   }
   outer(start,lo);outer(hi,end)
   const bound=cap?1:sqrt(1+(4*taper*B/L)**2)
   const count=max(1,ceil((hi-lo)*bound/step)),length=(hi-lo)/count
   for(let i=0;i<count;i++)for(const [node,weight] of across){
     const t=lo+length*(i+node),height=value(t)
     const x=(cap?t:height)-u,y=(cap?height:t)-v,s=x*x+y*y
     const du=cap?sign:-4*taper*B/L*(t/L)**3,dv=cap?0:sign
     const h=integral(s),w=length*weight
     if(s)mass+=w*h*(x*dv-y*du)/s
     roll+=w*(h-total)*dv
     pitch-=w*(h-total)*du
   }
 }
 for(const sign of [-1,1]){
   edge(true,sign,-tip,tip)
   edge(false,sign,-L,0)
   edge(false,sign,0,L)
 }
 return {mass,roll:roll+u*mass,pitch:pitch+v*mass}
}

// Summing pressure over the waterplane, then dividing by the waterplane
// moments, gives the small-angle equilibrium. The wake solver already
// has a plane. Combine gradients before converting to pitch and roll.
export function hullPressure(s){
 if(s?.type!==6||!waterImpacts(s).some(row=>s.time>row[2]&&s.time-row[2]<4))return null
 const disks=[]
 // Deferring quadrature until a packet can touch a boat keeps a throw
 // on the other side of the canal cheap.
 const wave=(p,head)=>disks.push({x:p.x,y:p.y,z:p.z,radius:p.reach,build:()=>annulus(p,head)})
 surfaceRings(s,wave)
 stirred(s,waterChart(s)?.current,null,p=>disks.push(dimple(p)))
 returnPatches(s,(p,t,weight)=>{
   const w=returnWave(p,t,weight)
   wave(w,q=>w.amplitude*exp(-.86*((q-w.front)/w.width)**2)*cos(w.k*q-w.phase))
 })
 if(!disks.length)return null
 return (x,y,z,yaw,L,B,wake=null)=>{
   let mass=0,roll=0,pitch=0
   const c=cos(yaw),d=sin(yaw)
   for(const p of disks){
     if(abs(y-p.y)>.48)continue
     const X=p.x-x,Z=p.z-z
     const u=c*X-d*Z,v=d*X+c*Z
     if(abs(u)>B+p.radius||abs(v)>L+p.radius)continue
     const m=moments(p.build?(p.field??=p.build()):p,u,v,L,B)
     if(!m)continue
     mass+=m.mass;roll+=m.roll;pitch+=m.pitch
   }
   if(!mass&&!roll&&!pitch)return wake
   const a=4*B*L
   return {heave:(wake?.heave??0)+mass/(a*area),
     pitch:atan(Math.tan(wake?.pitch??0)+pitch/(a*L*L*forward)),
     heel:atan(Math.tan(wake?.heel??0)-3*roll/(a*B*B*side))}
 }
}
