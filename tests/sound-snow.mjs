// The hush of fresh snow. The numbers of the ground come from ISO 9613-2, table 3, and what they do to a street
// is judged by the street: quieter, above all in the middle octaves, hardly any ring, and steps that creak.
import assert from 'node:assert/strict'
import {softGround} from '../dist/acoustics.js'
import {Hearing,causes} from '../dist/hearing.js'
causes.length=0
// 1. The table by hand, for both ends at 1.5 m and 100 m between them: c' = 1.5 + 14 e^(-.46*2.25) (1 - e^-2), twice, and the
// middle part 3 (1 - 30*3/100). At 63 Hz the ground makes no difference, from 2 kHz on it is 1.5 at each end.
{
 const g=softGround(100,1.5,1.5),c=2*(1.5+14*.35523*.864665)+.3
 assert(Math.abs(g[3]-c)<.02,'500 Hz: '+g[3]+' of '+c);assert.equal(g[0],0);assert(Math.abs(g[6]-3.3)<1e-9,'4 kHz: '+g[6])
}
// 2. A street between two rows of houses, a car that passes and somebody who walks.
const row=z=>[14,[-120,z,120,z,120,z+(z>0?12:-12),-120,z+(z>0?12:-12)],0,,,{use:'residential'}]
const map={lat:48.87,lon:2.29,buildings:[row(10),row(-10)],roads:[],green:[],things:{}}
const car={car:true,x:30,z:3,y:0,vx:0,vz:0,speed:13.9,seed:5,id:1,row:{name:'saloon'}}
function street(snow){
 const h=new Hearing(),s={type:6,key:'t',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-01-16',rate:1,snow}
 let q;const own=new Set()
 for(let i=0;i<30;i++){s.time=i*.12;s.target=[i*.16,1.6,0];q=h.hear(s,{city:{population:[car]},map,now:s.time,over:.12});for(const [w] of q.heard)if(w.startsWith('own:'))own.add(w)}
 return {level:q.level,room:q.frame.room,own:[...own],v:JSON.stringify(q.frame.voices)}
}
const bare=street(undefined),none=street(0),deep=street(.2),thin=street(.02)
assert.equal(none.v,bare.v,'no snow changes something')
assert(deep.level<bare.level-3&&deep.level>bare.level-12,'the hush: '+bare.level+' to '+deep.level)
assert(thin.level<bare.level-.4&&thin.level>deep.level+1,'a little snow: '+thin.level)
assert(deep.room.rt[1]<.85*bare.room.rt[1],'the ring: '+bare.room.rt[1]+' to '+deep.room.rt[1])
assert.deepEqual(deep.own,['own:snow']);assert(!bare.own.includes('own:snow')&&bare.own.length)
console.log('snow: a street of '+bare.level.toFixed(1)+' dB(A) has '+thin.level.toFixed(1)+' under 2 cm and '+deep.level.toFixed(1)+' under 20, and rings '+deep.room.rt[1].toFixed(2)+' s in place of '+bare.room.rt[1].toFixed(2))
