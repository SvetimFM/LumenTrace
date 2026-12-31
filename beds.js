// Candidate roots live on the global metre grid. Generate on the district
// worker, rejecting dry-land candidates under buildings or on carriageways.
// The first planter of each bundled location is surveyed against its offline
// footprint. It is fictional, like the other generated street furniture.
import {coverAt,settlement} from './land-cover.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {lawnsOf,covered} from './habitat.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {grounds} from './facts.js?v=a24778a34563'
import {pier} from './continuum.js?v=a24778a34563'
import {extents,inTheWay} from './solids.js?v=a24778a34563'

const starts={
 tokyo:[-.6875,-11.375],seattle:[-5.25,-.75],nyc:[-1.375,.6875],
 paris:[-48.1875,16.125],london:[17,7.25],venice:[-1.5,3.4375],
 alpine:[-1.875,-4.8125],canyon:[.5,1.375],estuary:[-33.25,-32.75],quay:[6.875,6.5]
}
const {abs,min,max,round,hypot,floor}=Math
export const landingBed=[-129.3125,-229.25]
export const waterfrontBed={id:'waterfront',anchor:pier.anchor,heading:pier.heading,waterfront:true}
function bounds(polygons,x,z){
 const result=[]
 for(const [,p,base] of polygons){
   if(base>1.6)continue
   let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
   for(let i=0;i<p.length;i+=2){
     l=min(l,p[i]);r=max(r,p[i]);t=min(t,p[i+1]);b=max(b,p[i+1])
   }
   if(x+90>l&&x-90<r&&z+90>t&&z-90<b)result.push({l,r,t,b,p})
 }
 return result
}
export function beds(A,g,s,view,avoid,level){
 const {ox=0,oz=0,field}=g,cx=view.x+ox,cz=view.z+oz
 const wild=!g.ground&&(g.wild||g.synthetic||field==='alpine'||field==='canyon')
 // A mapped city has soil where the map has a park or a flower bed. Only the
 // surveyed first planter stands on the pavement.
 const mapped=g.version>=2,lawns=mapped?lawnsOf(g):null,soil=(x,z)=>covered(lawns,x,z,0)
 // The root catalogue is a property of the parcel. Height can
 // change the representation, never which roots a lens may search.
 if(g.biome==='sea'||g.ground?.code===4)return []
 const out=[]
 function add(x,z,priority=false){
   const d=hypot(x-cx,z-cz)
   if(d>72)return
   const id=lotSeed(s.seed,round(x*16),round(z*16),927)
   // Plant in soil outside developed parcels. A road crossing a field
   // should not turn every cluster into a row of concrete planters.
   const cover=g.ground?coverAt(g,x-ox,z-oz,.47):null
   if(cover==='sand'||cover==='farmland'||cover==='water'||cover==='building'||cover==='road'||cover==='path')return
   const planter=g.ground?!cover&&settlement(g,x-ox,z-oz)>.2:!wild&&!(mapped&&soil(x-ox,z-oz))
   // The box, the coarse stems and the close lens share this elevation.
   const y=planter&&level?level(x-ox,z-oz):heightAt(g.ground,x-ox,z-oz)
   out.push({id,anchor:[x,y+1,z],heading:pier.heading,waterfront:false,priority,d,planter})
 }
 const start=g.synthetic?[-.6875,3.1875]:starts[field||s.key]
 if(start)add(...start,true)
 if(s.key==='seattle'){
   add(...landingBed,true)
   // The window planter is on the same global 1/16 m grid as the wild beds.
   const c=Math.cos(pier.heading),b=Math.sin(pier.heading)
   add(round(16*(pier.anchor[0]+1.06*c+.82*b))/16,round(16*(pier.anchor[2]-1.06*b+.82*c))/16,true)
 }
 const obstacles=bounds(grounds(g).concat(g.water),view.x,view.z)
 const roads=[]
 for(const a of A){
   const [,y,,kind]=a,[w,h,l]=extents(a)
   // Nothing flowers under the deck of a bridge or a flight of steps.
   if(kind!==3&&!inTheWay(kind)&&kind!==16||y-h>1.8&&!(mapped&&w*l>.5)||y+h<.02)continue
   if(abs(a[0]-view.x)<w+l+80&&abs(a[2]-view.z)<w+l+80)roads.push([a,w,l])
 }
 const safe=(x,z)=>{
   for(const {l,r,t,b,p} of obstacles){
     if(x<l-.9||x>r+.9||z<t-.9||z>b+.9)continue
     if(inside(x,z,p)||inside(x+.75,z-.4,p)||inside(x-.42,z,p)||
        inside(x,z+.42,p)||inside(x+.42,z,p)||inside(x,z-.42,p))return false
   }
   for(const [a,w,l] of roads){
     const u=x-a[0],v=z-a[2]
     if(abs(u*a[7]-v*a[8])<w+.47&&abs(u*a[8]+v*a[7])<l+.47)return false
   }
   return true
 }
 // The choice within each cell is independent of traversal and LOD order.
 // The margins leave at least 4 m between two neighbouring clusters.
 const pitch=24
 for(let i=floor((cx-72)/pitch);i<=floor((cx+72)/pitch);i++){
   for(let j=floor((cz-72)/pitch);j<=floor((cz+72)/pitch);j++){
     for(let k=0;k<(wild?3:13);k++){
       const key=lotSeed(s.seed,i,j,293+k)
       const x=i*pitch+2+(key%321)/16,z=j*pitch+2+((key>>>16)%321)/16
       if(start&&hypot(x-start[0],z-start[1])<5||avoid(x,z))continue
       if(mapped&&!soil(x-ox,z-oz)||!safe(x-ox,z-oz))continue
       add(x,z)
       break
     }
   }
 }
 out.sort((a,b)=>Number(b.priority)-Number(a.priority)||a.d-b.d||a.id-b.id)
 return out
}
