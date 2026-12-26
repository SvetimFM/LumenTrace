// Now and then a helicopter crosses the town. Which way, how high and when follows from
// the map and the clock: to jump to a moment shows the same as to have waited for it.
import {vehicles,vehicleId,paintTone} from './vehicles.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
const {PI,sin,cos,floor,round,max,abs,hypot}=Math
// Rays end 1200 metres away. From there on it comes in, a few points large.
const FAR=1500
// Every six minutes at most, as fast as such a machine cruises (Airbus H125, 63 m/s at
// most), lower with a town below it. How far over the roofs is assumed.
export const SLOT=360,SPEED=42,OVER=70,LEAST=190
const known=new WeakMap()
// The one of a slot of the timetable: where it begins, its heading and its height.
export function flightOf(g,slot){
 let own=known.get(g)
 if(!own)known.set(g,own=new Map())
 if(own.has(slot))return own.get(slot)
 const lot=rng(lotSeed(round(1e4*((g.lat??0)+(g.lon??0))),slot,0,977)),list=[0,1,2,3,4,5,6].map(lot),n=k=>list[k],angle=2*PI*n(1),aside=(60+260*n(2))*(n(3)<.5?-1:1),d=sin(angle),c=cos(angle)
 let high=LEAST
 // Over whatever stands within sixty metres of its way.
 const under=(x,z,r,h)=>{if(h>high-OVER&&abs(x*c-z*d-aside)<60+r&&abs(x*d+z*c)<FAR+r)high=h+OVER}
 for(const [h,p,,,,f] of g.buildings??[]){
   let r=0
   for(let i=2;i<p.length;i+=2)r=max(r,hypot(p[i]-p[0],p[i+1]-p[1]))
   under(p[0],p[1],r,max(h||0,f?.height??0,3.6*(f?.floors??0)))
 }
 for(const [x,z,a,b,,h] of g.far?.rows??[])under(x,z,hypot(a,b),h)
 const out=n(4)<.75?{angle,d,c,x:aside*c,z:-aside*d,high,start:slot*SLOT+n(5)*(SLOT-2*FAR/SPEED),seed:.05+.9*n(6)}:null
 if(own.size>16)own.clear()
 own.set(slot,out)
 return out
}
const one=new WeakMap()
export function flightsAt(g,{time,hour=12,wind=0,rain=0}){
 const row=vehicles[vehicleId('helicopter')]
 // Nobody flies for pleasure in a storm or in the small hours.
 if(!row||hour<6||hour>=23||rain>.8||wind>.85)return []
 const f=flightOf(g,floor(time/SLOT)),t=f?time-f.start:-1
 if(t<0||t>2*FAR/SPEED)return []
 const way=t*SPEED-FAR,x=f.x+way*f.d,z=f.z+way*f.c
 let a=one.get(f)
 if(!a){const colours=row.colours?.split(' ')??['b3202a'];one.set(f,a={seed:f.seed,car:true,kind:row.id,flies:true,steer:0,folds:null,nods:null,way:0,drawn:0,paint:paintTone(parseInt(colours[floor(f.seed*811.7%1*colours.length)],16),row.cloth)})}
 // It flies with its nose down by some degrees.
 return [Object.assign(a,{x,z,angle:f.angle,lift:f.high,climb:-.07,travel:way,speed:SPEED,vx:SPEED*f.d,vz:SPEED*f.c,climate:undefined,crew:undefined})]
}
