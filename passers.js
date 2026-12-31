// Who walks, sits and drives, as bodies that a ball bounces off. Their places follow from
// the clock of the traffic alone, never from the picture, so a throw ends in the same way
// at every speed of playing.
import {wakeField} from './wakes.js?v=a24778a34563'
import {trafficAt} from './streets.js?v=a24778a34563'
import {actorPose} from './actors.js?v=a24778a34563'
import {vehicles,templateOf} from './vehicles.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {substanceAt} from './mass.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {box,ball,round,piecesOf} from './pieces.js?v=a24778a34563'
const {atan2,min,hypot}=Math
const cloth=substanceId('cotton'),paint=substanceId('car-paint'),as=(id,...list)=>list.map(p=>Object.assign(p,{does:id}))
// Steps of the traffic in a second: between two of them everybody goes straight on.
export const STEPS=8
// Somebody who stands is 1.7 m tall and as wide as a trunk with its arms. Of somebody who sits
// only what is above the seat counts: the chair may be one that is carried away.
const upright=()=>as(cloth,round(.17,.2,.72,[0,.74,0]),ball(.11,[0,1.59,0]))
const seated=()=>as(cloth,round(.17,.18,.27,[0,.8,0]),ball(.11,[0,1.2,0]))
// Use the vessel's own sections through the water. An automobile
// rides above the street, so its collision envelope would leave a
// floating object free to enter the hull. Ignore fittings and the
// distant replacements, regardless of what the camera can see.
export function boatPieces(row){
 const t=templateOf(row.id),{q}=t,pieces=[]
 const area=row.wide*row.long
 for(let n=0;n<t.n;n++){
   const i=16*n,type=q[i+3]
   if(t.axle[n]>=0||t.level[n]<0||type!==25&&type!==7)continue
   const w=q[i+4],h=q[i+5],l=q[i+6]
   if(h<.025)continue
   const wet=q[i+1]-h<.2&&w>.12*row.wide&&l>.063*row.long
   // Keep a substantial deck, cabin wall or roof, including sections
   // above the water that can catch a falling object.
   if(!wet&&Math.max(w*l,l*h,h*w)<.038*area)continue
   for(const p of piecesOf(q,i)){
     p.does=substanceAt(q,i)
     pieces.push(p)
   }
 }
 return pieces
}
function vehicle({wide,long,high}){
 const w=wide/2,l=long/2
 if(wide<1)return as(cloth,round(.2,.2,.6,[0,1.05,0]),box(.05,.3,l,[0,.4,0]))
 if(high>1.9||long<2.6)return as(paint,box(w,(high-.25)/2,l,[0,(high+.25)/2,0]))
 // The body of a car up to its waist, and what is above the windows' lower edge.
 return as(paint,box(w,.33*high,l,[0,.15+.33*high,0]),box(.8*w,.18*high,.27*long,[0,.82*high,-.06*long]))
}
// Join the two poses by the shorter rotation. The sum of crosses
// of corresponding axes is 2 sin(angle) times its unit axis, in
// the world frame used for velocities by the contact solver.
function carriedTo(p,{origin:[x,y,z],basis}){
 const u=p.m,v=basis.flat(),dx=x-p.x,dz=z-p.z
 if(dx*dx+dz*dz>16||Math.abs(y-p.y)>1)return // a fresh appearance
 let X=0,Y=0,Z=0,d=-1
 for(let k=0;k<9;k+=3){
   X+=u[k+1]*v[k+2]-u[k+2]*v[k+1]
   Y+=u[k+2]*v[k]-u[k]*v[k+2]
   Z+=u[k]*v[k+1]-u[k+1]*v[k]
   d+=u[k]*v[k]+u[k+1]*v[k+1]+u[k+2]*v[k+2]
 }
 if(d<1)return
 const r=hypot(X,Y,Z),scale=r?STEPS*atan2(r,d)/r:0
 p.w=[X*scale,Y*scale,Z*scale]
 p.vx=STEPS*dx;p.vy=STEPS*(y-p.y);p.vz=STEPS*dz
}
// Everybody in a box [x0,y0,z0,x1,y1,z1] at a step of the traffic: {id,make,mass,x,y,z,yaw,vx,vz}.
export function passersAt(s,city,step,area,surface){
 const out=[]
 if(!city||s.type!==6)return out
 const now={...s,time:step/STEPS},list=trafficAt(now,city)
 let boats
 if(surface)surface.waves=wakeField(list,now.time,area,1/STEPS)
 for(const a of list){
   const kind=a.car?vehicles[a.kind]:null,boat=kind?.plan==='boat'
   const r=boat ? .5*hypot(kind.wide,kind.long)+1+Math.abs(a.speed??0)/STEPS : kind?kind.long/2+1:1
   if(a.x+r<area[0]||a.x-r>area[3]||a.z+r<area[2]||a.z-r>area[5])continue
   const y=kind?a.lift??heightAt(s.ground,a.x,a.z):a.ground?.(a.x,a.z)??heightAt(s.ground,a.x,a.z)
   if(y-(boat?kind.wide:0)>area[4]||y+(kind?.high??1.8)<area[1])continue
   if(boat){
     const {origin:[x,y,z],basis}=actorPose(now,a,0)
     const p={id:'car '+a.seed,make:()=>boatPieces(kind),mass:min(12000,170*kind.long*kind.wide),
       x,y,z,m:basis.flat(),yaw:a.angle,vx:a.vx||0,vz:a.vz||0}
     out.push(p)
     ;(boats??=new Map()).set(a.seed,p)
     continue
   }
   const sits=a.spot?.act==='sit'
   out.push({id:(a.car?'car ':'')+a.seed,make:kind?()=>vehicle(kind):sits?seated:upright,mass:kind?min(12000,170*kind.long*kind.wide):70,x:a.x,y,z:a.z,yaw:kind||a.c===undefined?a.angle:atan2(a.d,a.c),vx:a.vx||0,vz:a.vz||0})
 }
 if(boats){
   const end={...now,time:(step+1)/STEPS}
   for(const a of trafficAt(end,city))if(a.car&&boats.has(a.seed))carriedTo(boats.get(a.seed),actorPose(end,a,0))
 }
 return out
}
