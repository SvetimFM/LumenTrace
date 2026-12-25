// A tram that pulls away rings twice, once; one that stands, comes in or is far away does not.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Listener} from '../dist/sound-all.js'
import {record,meter,clicks} from './listen-fixture.mjs'
const rate=48000,QUIET=.02
const base={type:6,key:'none',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1}
function ride(speedAt,{far=7.5,pace=1,seconds=3}={}){
 const e=new Engine(rate),h=new Listener(),s={...base,rate:pace},said=[],strokes=[]
 const [x]=record(e,seconds,(i,e)=>{
   if(i%28)return
   s.time=i*128/rate*pace
   const tram={car:true,seed:42,x:far,z:0,vx:0,vz:0,speed:speedAt(s.time),row:{name:'streetcar'}}
   const {frame,heard}=h.hear(s,{city:{population:[tram]},now:e.time,over:28*128/rate})
   strokes.push(...frame.shots.filter(q=>q.tones.length===5).map(q=>q.at));said.push(...heard.filter(q=>q[0]==='gong'))
   e.frame({...frame,on:true,gain:QUIET})
 })
 return {x,strokes,said}
}
const away=ride(t=>t<1?0:(t-1)*1.1)
assert.equal(away.strokes.length,2,'strokes: '+away.strokes);assert(Math.abs(away.strokes[1]-away.strokes[0]-.27)<.001);assert.equal(away.said.length,1)
assert(away.strokes[0]>1&&away.strokes[0]<1.5,'it rings when it moves: '+away.strokes[0])
assert.equal(ride(t=>0).strokes.length,0,'one that stands');assert.equal(ride(t=>Math.max(0,6-3*t)).strokes.length,0,'one that comes in')
assert.equal(ride(t=>t<1?0:5,{far:300}).strokes.length,0,'one that is far away')
// Slow motion: the strokes are as far apart as the world is slow.
const slow=ride(t=>t<.5?0:2,{pace:.5});assert(Math.abs(slow.strokes[1]-slow.strokes[0]-.54)<.001,'slow: '+slow.strokes)
const a=away.strokes[0]*rate|0,loud=meter(away.x.subarray(a,a+rate/8),rate)-20*Math.log10(QUIET)
assert(loud>66&&loud<80,'a bell of '+loud);assert(clicks(away.x,rate)<60,'clicks '+clicks(away.x,rate))
console.log('tram: rings at',away.strokes.map(v=>v.toFixed(2)).join(' and '),'s,',loud.toFixed(1),'dB(A) at 7.5 m')
