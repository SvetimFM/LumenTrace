// What a pilot hears: the tone that so many turns of so many blades must have, a cabin as
// loud as others measured, silence in a balloon between two flames, and nothing on foot.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Listener} from '../dist/sound-all.js'
import {craft,newFlight,fly as move} from '../dist/aircraft.js'
import {tells} from '../dist/flying.js'
import {record,meter,fft} from './listen-fixture.mjs'
const rate=48000,QUIET=.004,N=16384
const base={type:6,key:'none',seed:7,target:[0,300,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:.6,hour:12,date:'2026-06-16',rate:1}
const map={lat:48.86,lon:2.35,buildings:[],roads:[[7,[0,0,1,1]]],green:[],things:{}}
function fly(riding,seconds=1.6){
 const e=new Engine(rate),h=new Listener(),s={...base,...riding&&{riding}};let said=[],level=0
 const [x]=record(e,seconds,(i,e)=>{
   if(i%28)return
   s.time=i*128/rate
   const got=h.hear(s,{city:{population:[]},map,now:e.time,over:28*128/rate})
   said=got.heard;level=got.level
   e.frame({...got.frame,on:true,gain:QUIET})
 })
 return {x:x.slice(-N-4096),said:said.map(q=>q[0]),level,loud:meter(x.slice(-rate),rate)-20*Math.log10(QUIET)}
}
function strongest(x,low,high){
 const re=Float64Array.from({length:N},(_,i)=>x[x.length-N+i]*(.5-.5*Math.cos(2*Math.PI*i/N))),im=new Float64Array(N);fft(re,im)
 let best=0,k=0;for(let j=Math.ceil(low*N/rate);j<high*N/rate;j++){const e=re[j]**2+im[j]**2;if(e>best){best=e;k=j}}
 return k*rate/N
}
const near=(got,want,by,what)=>assert(Math.abs(got-want)<=by,`${what}: ${got.toFixed(1)} instead of ${want} ± ${by}`)
const plane={craft:'plane',yaw:0,speed:60,power:.75,revs:2450}
// Two blades, 2450 turns a minute: 81.7 a second. Pilots read 91 to 93 dB(A) in such a cabin.
const cruise=fly(plane)
near(strongest(cruise.x,40,400),2450/60*2,4,'the blades of the plane, Hz')
near(cruise.level,92,2.5,'the cabin of the plane, dB(A)')
near(cruise.loud,cruise.level,3,'what is played, against what is told')
assert(cruise.said.includes('propeller')&&!cruise.said.includes('stall'))
assert(fly({...plane,power:0,revs:900}).level<cruise.level-6,'an idling engine is as loud as at cruise')
assert(fly({...plane,warn:true}).said.includes('stall'),'nobody warns of a stall')
// A flow makes noise with the sixth power of its speed: 18 dB when it doubles.
const slow=fly({craft:'glider',speed:22}),fast=fly({craft:'glider',speed:44})
near(fast.level-slow.level,18,2,'a glider twice as fast, dB')
assert(slow.level<cruise.level-20,'a glider roars like an engine')
// It drifts with the wind: less than on the same spot of the sky without a balloon.
const calm=fly({craft:'balloon',speed:0,power:0}),flame=fly({craft:'balloon',speed:0,power:1}),alone=fly(null)
assert(!calm.said.includes('wind')&&calm.level<alone.level-2,`wind in a balloon: ${calm.level.toFixed(1)} of ${alone.level.toFixed(1)} dB(A)`)
assert(flame.level>calm.level+30&&flame.said.includes('burner'),'the burner is not heard')
assert(!alone.said.some(w=>/propeller|rotors|burner|slipstream/.test(w)))
// A drone that hovers turns its rotors.
const hover=fly({craft:'drone',speed:0,power:.4,revs:5700})
near(strongest(hover.x,120,320),190,5,'the blades of the drone, Hz')
// The flight itself tells the ear: half a minute of a real one, and every craft has a voice of its own.
const around={ground:()=>0,wind:[0,0,0],rough:0}
for(const [name,what,speed] of [['plane','propeller',58],['drone','rotors',0],['glider','slipstream',30],['gull','slipstream',12]]){
 const f=newFlight(name,{y:300,speed})
 for(let i=0;i<600;i++)move(f,craft[name],{turn:0,lift:0,power:0,brake:0},around,.05)
 const r={craft:name,...tells(f,craft[name])},got=fly(r,.4)
 assert(got.said.includes(what),`${name} does not tell of its ${what}: ${got.said}`)
 if(name==='plane')near(got.level,91,5,'a plane that flies by itself, dB(A)')
}
console.log(`sound of the craft: plane ${cruise.level.toFixed(1)}, glider ${slow.level.toFixed(1)} and ${fast.level.toFixed(1)}, balloon ${calm.level.toFixed(1)} and ${flame.level.toFixed(1)}, sky alone ${alone.level.toFixed(1)} dB(A)`)
