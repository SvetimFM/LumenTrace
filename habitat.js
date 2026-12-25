// The vegetation and flight path planner runs once on the district worker.
// Only a compact list of safe points and flight curves leaves the worker.
import {coverAt,settlement} from './land-cover.js?v=e4181a4310c5'
import {lotSeed} from './architecture.js?v=e4181a4310c5'
import {grounds} from './facts.js?v=e4181a4310c5'
import {inside} from './mapdata.js?v=e4181a4310c5'
import {rng} from './world.js?v=e4181a4310c5'
import {extents,inTheWay} from './solids.js?v=e4181a4310c5'
import {cellAt,spread} from './cells.js?v=e4181a4310c5'
const {abs,min,max,round,hypot,sin,cos}=Math
// Every view asks for the bounds of the same outlines, so a list keeps its own.
const known=new WeakMap()
export function polyBounds(polys){
 let own=known.get(polys)
 if(own?.length!==polys.length)known.set(polys,own=polys.map(([,p])=>{
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let i=0;i<p.length;i+=2){x=min(x,p[i]);z=min(z,p[i+1]);X=max(X,p[i]);Z=max(Z,p[i+1])}
   return {x,z,X,Z,p}
 }))
 return own
}
// Where the map has green ground that is not sand.
const lawns=new WeakMap()
export function lawnsOf({green}){
 let own=lawns.get(green)
 if(own?.of!==green.length)lawns.set(green,own={of:green.length,list:polyBounds(green).filter((_,i)=>green[i][0]!=='sand')})
 return own.list
}
// A long list that is asked often knows which outlines lie about each cell.
const MANY=12,OFTEN=300,SIZE=60,grids=new WeakMap(),none=[]
function about(polys,x,z){
 let own=grids.get(polys)
 if(!own)grids.set(polys,own={asked:0,cells:null})
 if(!own.cells){
   if(own.asked++<OFTEN)return polys
   own.cells=new Map()
   for(const a of polys)spread(own.cells,a.x,a.z,a.X,a.Z,SIZE,a)
 }
 return own.cells.get(cellAt(x,z,SIZE))??none
}
export function covered(polys,x,z,r){
 for(const a of r||polys.length<MANY?polys:about(polys,x,z)){
   if(x<a.x-r||z<a.z-r||x>a.X+r||z>a.Z+r)continue
   if(inside(x,z,a.p))return true
   if(r>0&&(inside(x+r,z,a.p)||inside(x-r,z,a.p)||inside(x,z+r,a.p)||inside(x,z-r,a.p)))return true
 }
 return false
}
export function urbanHabitat(A,g,s,view,patch,flocks){
 if(g.biome==='sea'||g.ground?.code===4)return
 const {ox=0,oz=0}=g
 const walls=polyBounds(grounds(g)),water=polyBounds(g.water)
 const near=[]
 for(const e of A)if(e[3]===3||e[3]===16||inTheWay(e[3])){
   const [w,h,l]=extents(e)
   if(e[1]-h<2.2&&abs(e[0]-view.x)<105+w+l&&abs(e[2]-view.z)<105+w+l)near.push([e,w,h,l])
 }
 const free=(x,z,r)=>!near.some(([b,w,,l])=>{
   const dx=x-b[0],dz=z-b[2]
   return abs(dx*b[7]-dz*b[8])<w+r&&abs(dx*b[8]+dz*b[7])<l+r
 })
 const used=[]
 function tryPlant(x,z,a,k){
   if(hypot(x-view.x,z-view.z)>78||hypot(x+ox,z+oz)<2.4||!free(x,z,.9))return
   if(g.ground&&(settlement(g,x,z)<=.2||coverAt(g,x,z)))return
   if(covered(walls,x,z,1.05)||covered(water,x,z,.89)||used.some(p=>(p[0]-x)**2+(p[1]-z)**2<18))return
   used.push([x,z])
   patch(x+ox,z+oz,true,.84+.47*k,a)
 }
 // Real street furniture is reconstructed. Keep the planter footprint out
 // of all roads, including crossing roads, doorways and pedestrian signals.
 const streets=near.map(([e])=>e).filter(e=>e[3]===3&&e[1]<.05&&e[6]>=6).sort((a,b)=>b[6]-a[6])
 if(patch)for(const [x,,z,,w,,l,c,d] of streets){
   const heading=Math.atan2(d,c)
   // Derive the planter station from the unclipped street axis, including
   // generated waterfronts where a block can end in a basin or a bridge.
   const station=g.field?(x+ox)*d+(z+oz)*c-l:0
   const shift=g.field?Math.ceil((station+5.4)/18)*18-station:5.4
   for(let u=shift;u<2*l-4;u+=18){
     const X=x+d*(u-l),Z=z+c*(u-l)
     const r=rng(lotSeed(s.seed,round(X+ox),round(Z+oz),7154))
     for(const sign of [-1,1]){
       if(r()>.47)continue
       const side=sign*(w+1.17)
       tryPlant(X+c*side,Z-d*side,heading,r())
     }
   }
 }
 if(patch&&!streets.length&&water.length&&(g.ground||!g.wild)){
   // Canal towns can have no motor roads in the entire tile.
   for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
     const x=9*(round((view.x+ox)/9)+i)-ox,z=9*(round((view.z+oz)/9)+j)-oz
     if(!covered(water,x,z,4))continue
     const r=rng(lotSeed(s.seed,round(x+ox),round(z+oz),517))
     if(r()<.42)tryPlant(x,z,0,r())
   }
 }
 // A flock weaving below the skyline needs a continuous clear volume.
 // Fit its entire ellipse into a wide avenue, excluding spurs and bridges.
 let best=null,score=Infinity
 for(const [x,,z,,w,,l,c,d] of streets){
   if(l<15||w<2.85)continue
   const rz=min(l-3.1,32),rx=min(w-1.06,4.25)
   // Short streets own a lane at their midpoint. Long, potentially
   // clipped avenues use fixed 80 m stations on the uncut street.
   const station=(x+ox)*d+(z+oz)*c
   const eye=(view.x+ox)*d+(view.z+oz)*c
   const offset=80*round(eye/80)-station
   const q=l<75?0:offset
   if(abs(q)+rz+2>l)continue
   const X=x+d*q,Z=z+c*q,r=hypot(X-view.x,Z-view.z)
   if(r>76||r-rx*4>=score)continue
   let clear=true
   for(let u=-rz-1;u<=rz+1&&clear;u+=2.4)for(const side of [-rx,0,rx]){
     if(covered(walls,X+d*u+c*side,Z+c*u-d*side,.68)){clear=false;break}
   }
   if(!clear)continue
   score=r-rx*4
   const seed=lotSeed(s.seed,round(X+ox),round(Z+oz),7147)
   best={x:X,z:Z,rx,rz,c,d,seed,y:11.2+(seed%29)*.115,corridor:true}
 }
 if(best)flocks.unshift(best)
}
export function pairBlooms(nectar){
 const link=[]
 for(const [x,y,z,key] of nectar){
   let partner=-1,near=6.8
   for(let i=0;i<nectar.length;i++){
     const [X,Y,Z,K]=nectar[i]
     const d=hypot(x-X,y-Y,z-Z)
     if(K!==key&&d>.12&&d<near&&abs(Y-y)<1.35){partner=i;near=d}
   }
   link.push(partner)
 }
 return link
}
