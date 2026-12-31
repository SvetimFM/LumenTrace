// The lamps of vehicles as they light a street at night. Their shape is in
// optics/beams.wgsl, one text for both kernels. Here is which of them count for a
// picture, and their records at the end of its packet.
import {shining} from './actors.js?v=a24778a34563'
import {setVehicle,vehicles} from './vehicles.js?v=a24778a34563'
import * as light from './practical.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'

const {luxPerUnit,maxPacket}=light
// How many pairs of head lamps and of stop lamps a picture has at most, and the
// words of one.
export const HEADS=12,STOPS=4,BEAM_WORDS=12
// The word of a street that says where they start. 0: there are none. It is the spare one of
// the first group of waves (water.js), and in a street that a plant stands in as well.
export const beamsAt=1951
// They have the exposure of the other lamps of a street (nightGain in practical.js).
const ramp=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const nightOf=alt=>1-ramp(-.14,.06,alt),gain=light.nightGain??(alt=>2**(4*nightOf(alt)))
// The lamp of a bicycle gives 10 lux at 10 m (StVZO 67), 1000 candela, and one of a car
// 12500. Two stop lamps have some 100 candela each (UN R7: 60 to 185).
const bicycle=.08,stop=100

// Where a kind of vehicle has its lamps, on its foremost part: how far from the
// middle, how high and how far ahead.
const known=new WeakMap(),one=new Float32Array(16)
const lit={paint:1,paint2:1,way:0,steer:0,bones:[0,0,0,0,0],night:true,brake:true,turn:0,back:false,beacon:0},still={x:0,z:0,c:1,d:0}
export function lampsOf(t){
 let found=known.get(t)
 if(found)return found
 const mean=role=>{
   const at=[]
   for(let i=0;i<t.n;i++)if(t.job[i]===role&&!t.section[i]&&setVehicle(one,0,t,4,still,lit,null,i))at.push([Math.abs(one[0]),one[1],one[2]])
   if(!at.length)return null
   const [u,y,v]=[0,1,2].map(k=>at.reduce((n,p)=>n+p[k],0)/at.length)
   return {half:u<.12?0:u,y,v}
 }
 known.set(t,found={head:mean(4),stop:mean(6)})
 return found
}
// The records of all vehicles that shine at this moment, with the point that each
// lights most.
export function beamsOf(s,city){
 const out=[]
 if(!(s.alt<.06)||!(s.neon>0)||!city?.bodies)return out
 const sky=conditions(s),unit=s.neon*gain(s.alt)/luxPerUnit
 for(const a of city.bodies)if(a.car&&vehicles[a.kind].plan!=='boat'){
   const {spot,state,t}=shining(s,a,sky,city),{row}=t
   const lamps=lampsOf(t),{c,d}=spot,climb=state.climb,cc=Math.cos(climb),sc=Math.sin(climb)
   const small=row.plan==='cycle'&&row.top
   const add=(p,way,candela,tone,reach)=>{
     const v=p.v*cc-p.y*sc,x=spot.x+v*d,z=spot.z+v*c
     out.push({at:[x+way*reach*d,z+way*reach*c],stop:tone<0,
       record:[x,spot.y+p.y*cc+p.v*sc,z,p.half,way*d,way*c,way*Math.tan(climb),-t.hand||1,spot.vx,spot.vz,candela*unit*(p.half?1:.5),tone]})
   }
   if(state.night&&lamps.head)add(lamps.head,1,small?bicycle:1,state.warm,9)
   if(state.brake&&lamps.stop&&!small)add(lamps.stop,-1,stop,-1,2)
 }
 return out
}
// Those that matter for a picture come first. Where there are more, the last ones
// fade over some metres, or a car down the street would change its light at
// one step.
export function chosen(s,all,most){
 const [x,,z]=s.target,fx=Math.sin(s.yaw||0),fz=Math.cos(s.yaw||0),far=Math.min(1,28/(s.lens||28))
 for(const b of all){
   const u=b.at[0]-x,v=b.at[1]-z,ahead=u*fx+v*fz
   b.away=Math.hypot(u*fz-v*fx,ahead*(ahead>0?far:1.5))
 }
 const near=[...all].sort((a,b)=>a.away-b.away),next=near[most]?.away??Infinity
 return near.slice(0,most).map(({record,away})=>{
   const r=[...record];r[10]*=Math.min(1,(next-away)/8)
   return r
 })
}
export function withBeams(s,city,params){
 const all=beamsOf(s,city)
 params[beamsAt]=0
 if(!all.length)return params
 const list=[...chosen(s,all.filter(b=>!b.stop),HEADS),...chosen(s,all.filter(b=>b.stop),STOPS)],start=params.length
 if(start+1+list.length*BEAM_WORDS>maxPacket)return params
 const b=new Float32Array(start+1+list.length*BEAM_WORDS)
 b.set(params);b[beamsAt]=start;b[start]=list.length
 list.forEach((r,i)=>b.set(r,start+1+i*BEAM_WORDS))
 return b
}
