// One seeded population in geographic metres. A tree in the distance must
// keep its address, habit and age when a walk brings it into the near map.
import {rng} from './world.js?v=a24778a34563'
const {min,max,floor,hypot,cos,sin,PI,imul}=Math

export function woodlot(seed,i,j,lake,visit){
 const r=rng((imul(i,193307)^imul(j,1640531513)^seed)>>>0)
 r()
 const count=lake?floor(4+10*r()):floor(3*r())
 for(let b=0;b<count;b++){
   const x=(i+r())*40,z=(j+r())*40,h=4+r()**2*16
   if(hypot(x,z)<14||lake&&(x/215)**2+((z-137)/142)**2<1.012)continue
   // All the random draws precede the map clip.
   const variation=r()
   const mature=lake?ramp(290,525,hypot(x,z)):0
   const gain=mature?1+mature*(.16+.54*ramp(.25,.63,patch(x,z,seed))):1
   // A few birches on the scree. Wind-tolerant conifers take the
   // majority of the higher slope as well as the exposed crests.
   const upper=mature>.2?variation*(1-.22*mature):variation
   visit(x,z,lake?h*gain:.25+h*.09,upper)
 }
}

const ramp=(a,b,v)=>min(1,max(0,(v-a)/(b-a)))
export const timberReach=1240

// Spend the remaining geometry on the forest seen across the water. Its
// roots are on the *selected* facets, including coarser rings elsewhere
// around the lake. No dense buffer of trees survives between views.
export function timberline({ox=0,oz=0,seed},view,surface,budget,picked=null){
 const a=view.sector*PI/12,dx=sin(a),dz=cos(a)
 const outside=view.sector==null||view.altitude>120
 const stems=[],grade=[0,0]
 function stand(X,Z,h,v){
   const x=X-ox,z=Z-oz,R=hypot(x,z)
   if(R<=288||R>=timberReach)return
   const u=x-view.x,w=z-view.z,d=hypot(u,w)
   const aim=outside?1:ramp(.34,view.pixels>=2048?.86:.68,(u*dx+w*dz)/max(1,d))
   // Leave open meadows between neighbouring stands. Where the basin
   // steepens, the same change in grade that exposes rock limits roots.
   const light=patch(X,Z,seed),selected=picked?.(X,Z)
   if(light<.175&&!selected)return
   const vigour=ramp(.25,.63,light)
   const reach=ramp(232,1350,d)
   const score=(.23+.77*vigour)*(.52+.48*min(1,h/20))*(.08+.92*aim)/(1+reach*reach*.93)
   if(score<.084&&!selected)return
   const y=surface(x,z,grade)
   if(y>860&&!selected)return
   const slope=hypot(...grade),cover=ramp(1.33,.58,slope)*ramp(860,475,y)
   if(cover<.12&&!selected)return
   stems.push({x,y,z,h,v,score:selected?2:score*cover})
 }
 const cells=Math.ceil(timberReach/40),i0=floor(ox/40),j0=floor(oz/40)
 for(let i=-cells;i<=cells;i++)for(let j=-cells;j<=cells;j++)
   if(i*i+j*j<(cells+2)**2)woodlot(seed,i+i0,j+j0,true,stand)
 if(stems.length>budget){
   stems.sort((a,b)=>b.score-a.score)
   stems.length=budget
 }
 return stems
}

// Continuous stands rather than the boundaries of the 40 m seed cells.
function patch(x,z,seed){
 const k=seed*.0063
 return .5+.21*cos(.028*x-.019*z+k)+.17*sin(.041*z+.007*x-3.7*k)+.11*cos(.087*x+.059*z+k)
}
