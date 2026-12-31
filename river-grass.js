// Flexible blades in the same 16-word triangles as the fish. Only
// the drawing resolution depends on the available geometry budget.
// Neither the rooting pattern nor the cover seen by a fish does.
import {grassBeds,bendBed} from './grass-beds.js?v=a24778a34563'
import {displacementOf} from './displacement.js?v=a24778a34563'
import {hullsAt,hullsOf,carriesLeaves} from './immersion.js?v=a24778a34563'
import {drawDrift} from './drifting-leaves.js?v=a24778a34563'
import {shoalAt} from './shoal.js?v=a24778a34563'
import {waterChart} from './water.js?v=a24778a34563'
import {stirred} from './stir.js?v=a24778a34563'
import {packColour,packNormal,skinFacet} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {cos,sin,sqrt,min,floor}=Math
const leaf=substanceId('leaf')
const p=new Float64Array(36),n=new Uint32Array(12),ink=new Uint32Array(12),q=new Array(16)

// Each strip ends in one tip. Only the corners change as it bends.
const strips=[2,3,4].map(steps=>{
 const tri=[]
 for(let i=1;i<=steps;i++){
   const k=2*i
   tri.push(k-2,k-1,k)
   if(i<steps)tri.push(k+1,k,k-1)
 }
 return new Uint16Array(tri)
})
function ribbon(a,flow,steps,send,section){
 const {dx,dz,twist,spread,curve,tone}=a
 let {x,y,z}=a
 const ds=a.length/steps
 const drag=1.18-.36*spread
 const red=.063+.162*tone,green=.173+.133*tone,blue=.023+.026*tone
 for(let i=0;i<=steps;i++){
   // Unit tangents integrated at the segment midpoints preserve
   // arc length even if a vortex pushes a tip almost horizontal.
   const t=i/steps,f=i?(i-.5)/steps:0
   const load=drag*f*(1.9-.9*f),out=spread*(.35+2.25*f*f),curl=curve*(1.6*sin(f*5.4)-.85)
   const U=out*dx+load*flow.u-dz*curl,V=out*dz+load*flow.v+dx*curl
   const Y=1/sqrt(1+U*U+V*V),X=U*Y,Z=V*Y
   if(i){x+=X*ds;y+=Y*ds;z+=Z*ds}
   // Rotate the twisted width vector with the tangent. This stays
   // well conditioned when the flow is parallel to the width.
   const angle=twist*t-.22*twist,c=cos(angle),s=sin(angle)
   const A=dx*s-dz*c,B=dz*s+dx*c,d=A*X+B*Z
   const u=A-X*d/(1+Y),v=-d,w=B-Z*d/(1+Y)
   const nx=v*Z-w*Y,ny=w*X-u*Z,nz=u*Y-v*X
   const r=.5*a.width*(.7+.34*sin(3.55*t))*(1-t**5)
   for(let j=0;j<=(i===steps?0:1);j++){
     const k=i*2+j,side=2*j-1
     p[3*k]=x+r*side*u;p[3*k+1]=y+r*side*v;p[3*k+2]=z+r*side*w
     n[k]=packNormal(nx+.28*side*u,ny+.28*side*v,nz+.28*side*w)
     const light=a.light*(.22+1.06*t)*(1+.17*side)
     ink[k]=packColour(red*light,green*light,blue*light)
   }
 }
 const tri=strips[steps-2]
 if(section)section(p,n,ink,tri,leaf)
 else for(let j=0;j<tri.length;j+=3){
   skinFacet(q,0,p,n,ink,tri[j],tri[j+1],tri[j+2],leaf)
   send(q)
 }
}
export function drawRiverGrass(s,r,level,room,send,section=null){
 const beds=grassBeds(s).filter(b=>b.id===r.id)
 const countDrift=carriesLeaves(r)&&room>=4?drawDrift(s,r,beds.length?floor(room*.48):room,send):0
 room-=countDrift
 if(!beds.length||room<3)return countDrift
 const current=waterChart(s)?.current,cells=[],school=shoalAt(s)
 const displaced=school&&displacementOf(school),hulls=hullsAt(hullsOf(s),s.time)
 stirred(s,current,r.at,q=>cells.push(q))
 const total=beds.reduce((n,b)=>n+b.leaves.length,0)
 const sprouts=beds.reduce((n,b)=>n+b.shoots.length,0)
 let steps=[2,3,4][level]
 while(steps>2&&total*(2*steps-1)>room)steps--
 // Thin evenly around the bar before omitting an entire patch.
 const cost=2*steps-1,take=min([52,117,total][level],floor(room/cost),total)
 const young=level===2?min(sprouts,floor((room-cost*take)/3)):0
 let used=0,count=0,tips=0
 for(const b of beds){
   const flow=bendBed(b,current,s.time,cells,displaced,hulls)
   for(const a of b.leaves){
     count+=take
     if(count<total)continue
     count-=total
     ribbon(a,flow,steps,send,section)
     used+=cost
   }
   for(const a of b.shoots){
     tips+=young
     if(tips<sprouts)continue
     tips-=sprouts
     ribbon(a,flow,2,send,section)
     used+=3
   }
 }
 return used+countDrift
}
