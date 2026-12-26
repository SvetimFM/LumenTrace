import {conditions} from './weather.js?v=1f299a82ae99'
import {places} from './places.js?v=1f299a82ae99'
import {lotSeed} from './architecture.js?v=1f299a82ae99'
import {fires,fountains,vapours,nameOf,scaleOf} from './made-air.js?v=1f299a82ae99'
import {standsAt} from './pavement.js?v=1f299a82ae99'
// Steam out of the street, breath in the cold, and the smoke, fires and fountains that
// somebody has put there. Each is one record of eight words, and both kernels know its
// shape at any moment (plumes in optics/street.h): foot, height, width, thickness, kind, key.
export const STEAM=0,SMOKE=1,FIRE=2,BREATH=3,JET=4
export const PLUMES=10,plumeAt=2216
const {min,max,hypot,sin,cos,floor}=Math
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Manholes in the lanes, some of them over a leaking pipe. New York heats its houses with
// steam since 1882, so there it rises all year. Elsewhere warm sewers show in the frost.
const lids=new WeakMap()
function lidsOf(map,seed){
 let list=lids.get(map)
 if(list)return list
 list=[]
 for(const [n,[w,p,,bridge]] of (map.roads??[]).entries()){
   if(w<5||bridge)continue
   let left=35
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=hypot(dx,dz)
     for(;left<l;left+=70){
       const luck=lotSeed(seed,n,i,floor(left))/2**32,side=w*(luck*7%1<.5?-.2:.2)
       list.push({x:x+(dx*left-dz*side)/l,z:z+(dz*left+dx*side)/l,luck})
     }
     left-=l
   }
 }
 lids.set(map,list)
 return list
}
// What is made (dist/made.js) and lives in the air, by the rows of dist/made-air.js.
const own={
 fire([x,y,z],r,k){
   const f=fires[nameOf(r)]??fires.campfire,q=f.k*k,foot=y+f.high*k
   return [[x,foot,z,1.1*q,.75*q,1,FIRE],[x,foot+.9*q,z,5*q,.4*q,.35,SMOKE]]
 },
 fountain([x,y,z],r,k){const f=fountains[nameOf(r)]??fountains.basin;return [[x,y+f.high*k,z,f.rise*k,f.wide*k,1,JET]]},
 smoke([x,y,z],r,k){const f=vapours[r.what]??vapours['smoke:plume'];return [[x,y,z,f.rise*k,f.wide*k,f.thick,SMOKE]]},
 steam([x,y,z],r,k){const f=vapours[r.what]??vapours['steam:vent'];return [[x,y,z,f.rise*k,f.wide*k,f.thick,STEAM]]}
}
export function plumesOf(s,city){
 const out=[],q=conditions(s),[X,,Z]=s.target,map=places.get(s.key)
 const push=(row,key)=>out.push({row:[...row,key],far:hypot(row[0]-X,row[2]-Z)})
 for(const m of s.made??[]){
   const make=own[m.what?.split(':')[0]]
   if(make)for(const row of make(m.at,m,scaleOf(m)))push(row,m.id*7.31%64)
 }
 const steaming=s.key==='nyc'?.3:q.temp<3?.12:0
 if(map&&!s.overlook&&steaming)for(const {x,z,luck} of lidsOf(map,s.seed))if(luck<steaming&&hypot(x-X,z-Z)<95){
   push([x,city?.floor?standsAt(map.ground,city.floor,x,z):0,z,3.6,.42,(q.fall>0?.8:1.1)*(q.temp>20?.6:1),STEAM],luck*640%64)
 }
 if(q.temp<8)for(const a of city?.population??[])if(!a.car&&!a.pet&&hypot(a.x-X,a.z-Z)<11){
   const turn=a.angle??0
   push([a.x+.12*sin(turn),(a.y??0)+1.5,a.z+.12*cos(turn),.16,.075,min(1,(8-q.temp)/9),BREATH],turn+6.2831853*floor(a.seed*9))
 }
 // Tyres throw up what lies on the street: hardly at a walking pace, much more when a car hurries.
 const wet=q.lying>.01?0:smooth(.25,.8,q.film)
 if(wet)for(const a of city?.population??[]){
   const v=a.car?hypot(a.vx??0,a.vz??0):0
   if(!(v>4)||hypot(a.x-X,a.z-Z)>55)continue
   const much=wet*smooth(4,14,v),half=.5*(a.length??4.4)
   if(much>.05)for(const [back,share] of [[half,1],[half+1.8,.55]])
     push([a.x-back*a.vx/v,(a.y??0)+.06,a.z-back*a.vz/v,.75,.5,.55*much*share,STEAM],a.seed*64%64)
 }
 return out.filter(p=>p.row.every(Number.isFinite)).sort((a,b)=>a.far-b.far).slice(0,PLUMES).map(p=>p.row)
}
export function packPlumes(a,s,city){
 const list=s.type===6?plumesOf(s,city):[],wind=min(3,conditions(s).breeze/1.05)
 a.fill(0,plumeAt-6,plumeAt+8*PLUMES)
 if(!list.length)return
 a.set([wind,-.36*wind,0,0,0,list.length],plumeAt-6)
 a.set(list.flat(),plumeAt)
}
