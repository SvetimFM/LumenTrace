// The traffic solver asks once per tick, before any road user moves.
// No camera inputs. The manual wetness dial (rain) is a surface finish.
// A past, including the one from turning off a storm, really dries.
import {conditions,hasWeather,skies} from './weather.js?v=a24778a34563'
import {atSurface,streetHeat,spread} from './street-heat.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {refill,tyreField} from './tyre-tracks.js?v=a24778a34563'
const {min,max,sqrt,round,exp}=Math
const record=skies.indexOf('Record')
const active=s=>hasWeather(s)&&(s.past||s.snow>0||s.forecast===record||s.forecast&&(s.weatherStrength??.8)>0)
// Keep the traffic history over small lighting adjustments, as bustle does.
// Use the exact hour for recorded data and near a change of weather so that
// the deposit never falls on the wrong side of the clock.
function hourOfRoad(s){
 const hour=s.hour??12
 if(s.forecast===record||s.past&&Math.abs((Date.parse(s.date)||0)/36e5+hour-s.past[0])<.25)return hour
 return round(hour*4)/4
}
export function roadKey(s,weatherEdits=false){
 if(!active(s)&&!(weatherEdits&&hasWeather(s)))return null
 return [s.forecast??0,s.weatherStrength??.8,s.snow,s.past,s.warmer,s.wind,s.lat,weatherEdits?s.hour:hourOfRoad(s),weatherEdits||s.forecast===record?s.record:null]
}
function surface(q,wet=q.film,depth=q.lying,pressed=0){
 // One tyre cuts through a dusting, but on a deep bed it compacts
 // what remains. Use the same transition as the visible rut. A
 // fully packed track tends towards the tyre model's .285 peak.
 const t=min(1,max(0,(depth-.015)/.045)),bed=t*t*(3-2*t)
 const pools=min(1,q.pool/.2),snow=(1-exp(-depth/.055))*(1-pressed*(1-bed)),spray=1-exp(-q.rain/14)
 // Assumed fractions of dry braking force. The two surfaces mix by
 // snow cover. A saturated film and water standing over it both count.
 const asphalt=1-.18*wet-.14*pools,water=(1-asphalt)/.32
 const grip=(1-snow)*asphalt+snow*(.38-.095*pressed*bed)
 // Drivers keep half the visual range for recognition and reaction.
 // Solve v*t + v²/(2b) = sight/2. Haze in a distant skyline costs nothing.
 const obscured=max(0,1-q.sight/180),delay=.4*(1-grip)+.4*spray+.65*obscured
 if(grip===1&&!delay)return null
 const brake=2.2*grip,loss=brake*(1.1+delay)
 return {grip,water,snow,brake,delay,limit:sqrt(loss*loss+brake*q.sight)-loss,pace:sqrt(grip)*(1-.08*spray),
   walk:(1-.3*snow)*(1-.08*pools-.06*spray-.04*obscured)}
}
// A walker chooses among possible velocities in traffic.js. Price a
// step by the most exposed point on the next two seconds of that path.
// The weights are preferences, not barriers. A crowded kerb still has
// priority. Water in a raised basin and a fire on a different floor
// do not occupy the pavement below them.
function exposure(s,sources){
 const patches=[]
 for(const p of sources){
   if(!p.current||p.r.does?.ghost||p.r.does?.path||p.r.does?.fall)continue
   const strength=p.flux/650+(p.rate??0)*8
   if(strength>.04)patches.push({p,strength:min(20,strength)})
 }
 if(!patches.length)return
 return (x,z,offset=0)=>{
   let nearby,y
   for(const q of patches){
     const p=q.p,d=p.drift??0,X=p.x+d-x,Z=p.z-.36*d-z
     if(X*X+Z*Z>(p.range+5)**2)continue
     y??=heightAt(s.roadside?.ground??s.ground,x,z)+offset
     if(Math.abs(p.y-y)>.22)continue
     ;(nearby??=[]).push({X,Z,p,strength:q.strength})
   }
   if(!nearby)return
   return (vx,vz)=>{
     const vv=max(.0001,vx*vx+vz*vz)
     let cost=0
     for(const {X,Z,p,strength} of nearby){
       // Include a short reaction interval. Moving out of a spray
       // already overhead is better than staying at its centre.
       const t=max(.45,min(2,(X*vx+Z*vz)/vv))
       cost+=strength*spread(p,(X-vx*t)**2+(Z-vz*t)**2)
     }
     return cost
   }
 }
}
// A single regional solution per tick. Only ask for a local one on
// roads touched by jets, thaw or another car's rear tyres.
export function roadProfile(s){
 const field=streetHeat(s)
 if(!active(s)&&!field.all.length)return dry
 const q=conditions({...s,hour:hourOfRoad(s),rain:0}),regional=surface(q)
 const rate=refill(q.rain),heat=field.surface
 const profile=(x,z,deck,offset=0,driver,tracks)=>{
   let wet=q.film,snow=q.lying
   for(const p of heat){
     if((p.x-x)**2+(p.z-z)**2>=p.range*p.range)continue
     // Drivers report an absolute deck height. Elsewhere walkers and
     // cars are as high as the street. A jet upstairs stays upstairs.
     const y=deck??heightAt(s.roadside?.ground??s.ground,x,z)+offset
     if(Math.abs(p.y-y)>.22)continue
     ;({snow,wet}=atSurface(s,x,y,z,q,field))
     break
   }
   let pressed=0
   if(tracks&&driver){
     const y=driver.lift??deck??0
     if(wet>.015)wet*=1-.62*tracks(driver,y,rate)
     if(snow>.001)pressed=tracks(driver,y,rate,true)
   }
   return !pressed&&wet===q.film&&snow===q.lying?regional:surface(q,wet,snow,pressed)
 }
 profile.wet=q.film>.015||heat.some(p=>p.water>0||p.dose>0&&q.lying>0)
 profile.snowy=q.lying>.001
 if(field.all.length)profile.exposure=exposure(s,field.all)
 return profile
}
const dry=()=>null
export function roadWeather(s,where,traffic){
 if(!where)return active(s)?surface(conditions({...s,hour:hourOfRoad(s),rain:0})):null
 const here=roadProfile(s)
 const tracks=(here.wet||here.snowy)&&traffic?.length?tyreField(s,traffic,null,null,where,here.snowy):null
 return here(where.x,where.z,where.lift??where.y,0,where,tracks)
}
