// Who walks, sits and drives, as bodies that a ball bounces off. Their places follow from
// the clock of the traffic alone, never from the picture, so a throw ends in the same way
// at every speed of playing.
import {trafficAt} from './streets.js?v=21db25e10399'
import {vehicles} from './vehicles.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'
import {box,ball,round} from './pieces.js?v=21db25e10399'
const {atan2,min}=Math
const cloth=substanceId('cotton'),paint=substanceId('car-paint'),as=(id,...list)=>list.map(p=>Object.assign(p,{does:id}))
// Steps of the traffic in a second: between two of them everybody goes straight on.
export const STEPS=8
// Somebody who stands is 1.7 m tall and as wide as a trunk with its arms. Of somebody who sits
// only what is above the seat counts: the chair may be one that is carried away.
const upright=()=>as(cloth,round(.17,.2,.72,[0,.74,0]),ball(.11,[0,1.59,0]))
const seated=()=>as(cloth,round(.17,.18,.27,[0,.8,0]),ball(.11,[0,1.2,0]))
function vehicle({wide,long,high}){
 const w=wide/2,l=long/2
 if(wide<1)return as(cloth,round(.2,.2,.6,[0,1.05,0]),box(.05,.3,l,[0,.4,0]))
 if(high>1.9||long<2.6)return as(paint,box(w,(high-.25)/2,l,[0,(high+.25)/2,0]))
 // The body of a car up to its waist, and what is above the windows' lower edge.
 return as(paint,box(w,.33*high,l,[0,.15+.33*high,0]),box(.8*w,.18*high,.27*long,[0,.82*high,-.06*long]))
}
// Everybody in a box [x0,y0,z0,x1,y1,z1] at a step of the traffic: {id,make,mass,x,y,z,yaw,vx,vz}.
export function passersAt(s,city,step,area){
 const out=[]
 if(!city||s.type!==6)return out
 for(const a of trafficAt({...s,time:step/STEPS},city)){
   const kind=a.car?vehicles[a.kind]:null,r=kind?kind.long/2+1:1
   if(a.x+r<area[0]||a.x-r>area[3]||a.z+r<area[2]||a.z-r>area[5])continue
   const y=kind?a.lift??heightAt(s.ground,a.x,a.z):a.ground?.(a.x,a.z)??heightAt(s.ground,a.x,a.z)
   if(y>area[4]||y+(kind?.high??1.8)<area[1])continue
   const sits=a.spot?.act==='sit'
   out.push({id:(a.car?'car ':'')+a.seed,make:kind?()=>vehicle(kind):sits?seated:upright,mass:kind?min(12000,170*kind.long*kind.wide):70,x:a.x,y,z:a.z,yaw:kind||a.c===undefined?a.angle:atan2(a.d,a.c),vx:a.vx||0,vz:a.vz||0})
 }
 return out
}
