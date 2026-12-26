// Standing on another world: where the eye is when the feet are on measured ground, which
// lights reach it, and how one walks and jumps where things weigh a sixth. No picture is
// made here: this gives the ground pass and the body pass their numbers.
import {bodies,rad,au,dot,cross,add,sub,scaled,size,unit,stand,under,sunLux,shine,eclipsed,lit} from './cosmos-bodies.js?v=0e2865b371bb'

const {PI,sin,cos,asin,exp,log,min,max,abs,hypot,sqrt}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)}
// The sphere that the heights of a site are counted from, km.
export const datum={moon:1737.4,mars:3396}
// Eyes above the soles, m. Above `top` the ground is too small a patch and the ball takes over.
export const eyes=1.7,top=20000
// What legs give: the speed that lifts a person 35 cm on the Earth.
export const leap=2.62
// Dust over Mars on an ordinary day: optical depth at the zenith, and its scale height in km.
export const dust={depth:.6,scale:11.1}
const moonsOf={earth:['moon'],mars:['phobos','deimos']}

// Somebody who has just come down over the middle of a site and is still `over` metres up.
export function arrive(id,site,over=top){
 return {site:id,body:site.body,east:0,north:0,over,az:0,tilt:0,rise:0,goal:log(eyes),walked:0,foot:1,prints:[],aloft:false}
}
// From high up one looks straight down with north at the top, as the eye in orbit does.
// On the way down the head comes up to where it was turned.
export const lean=over=>smooth(log(max(over,1)/400)/log(top/400))

// The eye and its axes (km from the Sun, as everything), and what the ground pass asks for.
// `ground` is the height of the ground under the eye in metres above the datum.
export function standing(st,site,days,at,ground=0){
 const R=datum[st.body]*1000,b=bodies[st.body]
 const base=stand(st.body,site.lat,site.lon,days,at[st.body])
 const up=unit(add(base.up,add(scaled(base.east,st.east),base.north,st.north),1/R))
 const east=unit(add(base.east,up,-dot(base.east,up))),north=cross(up,east)
 const z=ground+st.over,eye=add(at[st.body],up,(R+z)/1000)
 const s=lean(st.over),a=st.az*(1-s)*rad,t=(st.tilt+(-90-st.tilt)*s)*rad
 const forward=unit(add(scaled(add(scaled(east,sin(a)),north,cos(a)),cos(t)),up,sin(t)))
 const right=unit(add(scaled(east,cos(a)),north,-sin(a))),over=cross(right,forward)
 const toSun=sub(at.sun,eye),sunFar=size(toSun),sun=scaled(toSun,1/sunFar)
 // Who can stand before the Sun: the planet for its moon, the moons for their planet.
 const before=[b.around&&b.around!=='sun'?b.around:null,...moonsOf[st.body]??[]].filter(id=>id&&at[id])
 let share=1
 for(const id of before)share*=1-eclipsed(eye,id,at[id])
 // The second light: the planet in the sky of its moon.
 const lamp=b.around&&b.around!=='sun'&&at[b.around]?b.around:null
 const toLamp=lamp?sub(at[lamp],eye):null
 const high=d=>asin(clamp(dot(d,up),-1,1))/rad
 // The body pass draws a ball just under the feet, or the eye would be inside the mean ball in a lowland.
 const flat=1-(b.flat??0)*sin(site.lat*rad)**2
 const sunk={id:st.body,radius:(R+min(ground-3,site.low===undefined?ground-3:(site.low+site.high)/2))/1000/flat}
 return {
  eye,right,up:over,forward,zenith:up,east,north,sunk,
  sunHigh:high(sun),lamp,lampHigh:lamp?high(unit(toLamp)):null,lampLit:lamp?lit(at[lamp],eye):null,
  // How far below the level the horizon lies from so high up, degrees.
  dip:Math.acos(min(1,R/(R+max(st.over,0))))/rad,
  ground:{
   body:st.body,site:st.site,eye:[st.east,st.north,z],east:base.east,north:base.north,up:base.up,
   sun,sunLux:sunLux*(au/sunFar)**2,sunShare:share,sunWidth:asin(min(1,695700/sunFar)),
   fill:lamp?unit(toLamp):[0,0,1],fillLux:lamp?shine(lamp,at[lamp],eye):0,fillTint:lamp?bodies[lamp].tint:[1,1,1],
   fillWidth:lamp?asin(min(1,bodies[lamp].radius/size(toLamp))):.01,
   albedo:b.albedo,tint:b.tint,air:st.body==='mars'?dust:null,prints:new Float32Array(st.prints)
  }
 }
}
// How bright the ground is for the film: what an even ground under this Sun and this lamp sends back.
export function glow(view){
 const g=view.ground,air=g.air?exp(-g.air.depth/max(.08,dot(g.sun,view.zenith))):1
 const sunHigh=dot(g.sun,view.zenith),lampHigh=dot(g.fill,view.zenith)
 return g.albedo/PI*(g.sunLux*g.sunShare*air*max(0,sunHigh)+(g.air?g.sunLux*.12*smooth((sunHigh+.1)/.3):0)+g.fillLux*max(0,lampHigh))
}
// How much of the Sun's glare reaches the lens: none when it is behind the ground, less through dust.
export function glare(view){
 const g=view.ground,h=asin(clamp(dot(g.sun,view.zenith),-1,1))/rad
 return smooth((h+view.dip+.3)/.5)*(g.air?exp(-g.air.depth/max(.05,sin(max(h,0)*rad))):1)*g.sunShare
}

// One moment of walking. `want` is {ahead,side,turn,jump} from the keys, each -1..1; `height(east,north)` gives
// the ground. Gravity is the body's. Returns the state, changed in place.
export function walk(st,dt,want,site,height){
 const g=bodies[st.body].gravity??1.62,reach=((site.cells??512)/2-3)*site.metres
 const ground=()=>height(st.east,st.north)??0
 if(want.turn)st.az=((st.az+want.turn*70*dt)%360+360)%360
 const onFeet=!st.aloft&&st.over<=eyes+.01
 // On foot a stroll. Higher up one covers ground as fast as it passes below.
 const pace=onFeet||st.aloft?1.5*(want.fast?2.2:1):max(3,st.over*.6)
 if(onFeet||!st.aloft){
  const a=st.az*rad,move=hypot(want.ahead||0,want.side||0)
  if(move>0){
   const k=pace/max(1,move)
   st.vx=(sin(a)*(want.ahead||0)+cos(a)*(want.side||0))*k
   st.vy=(cos(a)*(want.ahead||0)-sin(a)*(want.side||0))*k
  }else st.vx=st.vy=0
 }
 const was=ground(),x=st.east,y=st.north
 st.east=clamp(st.east+(st.vx||0)*dt,-reach,reach);st.north=clamp(st.north+(st.vy||0)*dt,-reach,reach)
 const now=ground(),gone=hypot(st.east-x,st.north-y)
 if(st.aloft){
  // A leap: the ground comes up or falls away below, the body keeps its arc.
  st.rise-=g*dt
  st.over+=st.rise*dt-(now-was)
  if(st.over<=eyes){st.over=eyes;st.rise=0;st.aloft=false;st.landed=true}
 }else if(onFeet){
  st.over=eyes
  if(want.jump){st.aloft=true;st.rise=leap}
  st.walked+=gone
  // A print for every step, left and right of the way.
  if(st.walked>=.62&&gone>0){
   st.walked=0
   st.foot=-st.foot
   const k=.11*st.foot/gone
   st.prints.push(st.east+(st.north-y)*k,st.north-(st.east-x)*k)
   if(st.prints.length>512)st.prints.splice(0,st.prints.length-512)
  }
 }else{
  // Carried by the wheel: up or down in even steps of the logarithm.
  const h=log(st.over),d=st.goal-h
  st.over=abs(d)<2e-3?exp(st.goal):exp(h+d*(1-exp(-dt*1.7)))
  if(st.over<=eyes+.01)st.over=eyes
 }
 return st
}
// The wheel while standing: up from the ground and down to it.
export function lift(st,amount){
 if(st.aloft)return st
 // In the middle of a long way the hand takes over from where the eye is.
 const h=abs(st.goal-log(st.over))>1.5?log(st.over):st.goal
 st.goal=clamp(h+amount,log(eyes),log(top*1.6))
 if(st.goal>log(eyes)+.02&&st.over<=eyes+.01)st.over=eyes*1.02
 return st
}
// Above the top the eye goes back into orbit over the point that is below it.
export function orbitOf(st,view,days,at){
 const p=under(st.body,view.eye,days,at[st.body])
 return {anchor:st.body,range:size(sub(view.eye,at[st.body])),lat:p.lat,lon:p.lon,yaw:0,pitch:0}
}
// Words for where the lights stand.
export function skyWords(view,body){
 const deg=x=>Math.round(abs(x))+'°',where=h=>h>=0?deg(h)+' high':deg(h)+' below the horizon'
 let text='The Sun is '+where(view.sunHigh)+'.'
 if(view.ground.sunShare<.999)text+=view.ground.sunShare<.001?' It is wholly hidden.':' '+Math.round((1-view.ground.sunShare)*100)+' % of it is hidden.'
 if(view.lamp)text+=' The '+bodies[view.lamp].name+' is '+where(view.lampHigh)+', '+Math.round(view.lampLit*100)+' % lit.'
 return text
}
