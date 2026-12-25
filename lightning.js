import {conditions} from './weather.js?v=e4181a4310c5'
import {rng} from './world.js?v=e4181a4310c5'
// Every flash of a storm has its place and its moment, and both follow from the seed and
// the clock alone: a picture, a film and a seek meet the same one. The light comes at
// once, the thunder by its way (`thunder`, for whoever wants to hear it).
const {max,min,exp,sin,cos,hypot,atan2,floor,PI}=Math
// One flash at most in so many seconds. Nobody who is sensitive to flicker should be
// harmed: guidelines allow three in one second, here there are two in five.
const SLOT=5,LONG=.9
const cell=(s,k)=>{
 const r=rng((((s.seed??1)*2654435761^k*40503)>>>0)%2147483646+1);r();r()
 // The storm comes and goes, and is nearest at some hundred metres.
 const way=sin(k*SLOT/260+((s.seed??0)%89)/89-.5),from=((s.seed??0)%360)*PI/180
 const mx=5200*way*sin(from)+700*cos(from),mz=5200*way*cos(from)-700*sin(from)
 const a=2*PI*r(),d=3200*r()**.7
 return {chance:r(),time:(k+.1+.7*r())*SLOT,x:mx+d*sin(a),z:mz+d*cos(a),height:1100+900*r(),second:.09+.13*r(),power:.55+.9*r(),key:floor(r()*4096),cloud:r()<.45}
}
// The flashes between two moments of a scene, with x, z in metres of the district.
export function strikes(s,from,to){
 const {storm}=conditions(s),out=[]
 if(!(storm>0))return out
 for(let k=floor(from/SLOT);k*SLOT<to;k++){
   const c=cell(s,k)
   if(c.time>=from&&c.time<to&&c.chance<.25+.65*storm)out.push(c)
 }
 return out
}
// What the flash of this moment sends into the street: the direction it comes from, how
// strong it is beside the sun of a clear day (about 2.5), and its key for the shape of it.
export function flashOf(s,time=s.time||0){
 const [c]=strikes(s,max(0,time-LONG),time+1e-6)
 if(!c)return null
 // Who asked for little motion sees the sky brighten and fade, without a flicker.
 const calm=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const t=time-c.time,pulse=t=>t<0?0:min(1,t/.03)*exp(-t/.13)
 const now=calm?.3*sin(PI*min(1,t/LONG)):pulse(t)+.6*pulse(t-c.second)
 // From the middle of the channel. A flash inside the cloud is spread over its base.
 const x=c.x-s.target?.[0]||0,z=c.z-s.target?.[2]||0,far=hypot(x,z,.5*c.height),near=max(400,far)
 const light=now*c.power*min(3.2,2.6*(1500/near)**1.6)*(c.cloud?.45:1)
 return light>.004?{light,x,z,y:.5*c.height,az:atan2(x,z),up:c.height/max(200,hypot(x,z)),far,key:c.key,cloud:c.cloud}:null
}
// For both kernels, behind the words of packWeather.
export function packFlash(a,s){
 const f=flashOf(s)
 a.set(f?[f.light,f.az,f.up,f.cloud?-1:f.key]:[0,0,0,0],2206)
}
// Tells the others of each flash that the clock has just passed, and of nothing else: whoever
// hears it knows how far away it was. delay: when it was, as seconds from now.
export function attach(world){
 return world.on('step',(s,seconds,passed)=>{
   if(!(passed>0)||passed>2)return
   for(const c of strikes(s,seconds-passed,seconds)){
     world.emit?.('thunder',{at:[c.x,c.cloud?c.height:0,c.z],length:(c.cloud?2.2:3)*c.height,delay:c.time-seconds,power:c.power,seed:c.key})
   }
 })
}
