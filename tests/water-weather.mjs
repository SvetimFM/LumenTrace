// Short waves get their energy from local wind and impacts. Haze and
// residual pavement wetness should not create waves on sheltered water.
import assert from 'node:assert/strict'
import {generate,pack} from '../dist/world.js'
import {waterOffset,waterWords} from '../dist/practical.js'
import {waterAt} from '../dist/water.js'
import {conditions} from '../dist/weather.js'
const {sqrt,hypot,PI}=Math
const roll=s=>pack(s).slice(waterOffset,waterOffset+waterWords)
const first={...generate(0,8322),objects:[],type:6,field:'quay',time:3.251,wind:.04,rain:0,weather:0,forecast:0,waves:1}
function bands(s){
 const a=roll(s)
 let long=0,short=0
 for(let i=0;i<4*a[0];i++){
   const j=16+(i>>2)*24+(i&3),f=hypot(a[j],a[j+4])
   const e=(2*PI*f*a[j+16])**2/2
   if(f<2)long+=e
   else short+=e
 }
 return [sqrt(long),sqrt(short)]
}
for(const {ground} of [{},{ground:{code:4}}]){
 const s={...first,ground}
 const still=bands(s),gale=bands({...s,wind:1.4}),wet=bands({...s,rain:1,weather:1})
 const rain=bands({...s,forecast:2,weatherStrength:1})
 const snow=bands({...s,forecast:3,weatherStrength:1})
 console.log(ground?'sea':'harbour','rms gradient', {still,wet,gale,rain,snow})
 assert.deepEqual(still,wet)
 assert.deepEqual(still,snow)
 assert(rain[1]>still[1]*1.5&&rain[0]<still[0]*1.12)
 assert(gale[1]/still[1]>1.5*gale[0]/still[0])
 // Rain is a forcing of that same field. Neither lens choice nor
 // checking the weather at a later time may perturb its random phases.
 const at=t=>({...s,time:t,forecast:4,weatherStrength:1})
 const phases=p=>Array.from({length:p[0]},(_,i)=>[...p.slice(24+i*24,28+i*24)])
 assert.deepEqual(phases(roll(s)),phases(roll(at(s.time))))
 const series=Array.from({length:160},(_,i)=>at(i*.17))
 const order=series.sort((a,b)=>conditions(a).fall-conditions(b).fall)
 assert(bands(order.at(-1))[1]>bands(order[0])[1]*1.3)
 const checks=series.map(q=>waterAt(q,.58,-1.797))
 for(let i=series.length-1;i>=0;i--){
   assert.deepEqual(waterAt({...series[i],lens:132.21},.58,-1.797),checks[i])
 }
}
