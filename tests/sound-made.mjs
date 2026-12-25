// What somebody places in the world sounds by itself, and what others tell of is heard: a fire, a
// clock that ticks once a second, a hit, thunder that comes later the farther it is.
import assert from 'node:assert/strict'
import {Listener} from '../dist/sound-all.js'
import {soundOf,covered} from '../dist/sound-made.js'
import {Engine} from '../dist/sound-engine.js'
import {record,meter} from './listen-fixture.mjs'
const rate=48000,map={lat:48.8,lon:2.3,buildings:[],roads:[[7,[0,0,1,1]]],green:[],things:{}}
const base={type:6,key:'test',seed:7,target:[0,1.5,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:3,date:'2026-06-16',rate:1}
function play(made,seconds,told){
 const h=new Listener(),e=new Engine(rate),s={...base,made},shots=[],words=new Set()
 const [x]=record(e,seconds,(i,e)=>{
   if(i%19)return
   s.time=i*128/rate
   if(i===19&&told)h.tell(...told)
   const q=h.hear(s,{city:{population:[]},map,now:e.time,over:.0507})
   for(const v of q.frame.shots)shots.push(Object.assign([v.at],{hz:v.tones?.[0]?.[0],l:v.l}));for(const [w] of q.heard)words.add(w)
   e.frame({...q.frame,on:true,gain:1})
 })
 return {x,shots,words,level:meter(x.subarray(rate>>1),rate)}
}
assert.equal(soundOf({what:'fire:campfire'}),'fire');assert.equal(soundOf({what:'shape:box'}),null);assert.equal(soundOf({what:'shape:box',does:{sound:'bell'}}),'bell');assert.equal(soundOf({what:'shape:box',does:{sound:'constructor'}}),null)
const nothing=play([],2),fire=play([{id:3,what:'fire:campfire',at:[2,0,0]}],2),clock=play([{id:4,what:'shape:box',at:[0,1,1],does:{sound:'clock'}}],4.2)
assert(fire.level>nothing.level+10&&fire.level<62,`a fire at 2 m has ${fire.level}, the night ${nothing.level}`);assert(fire.words.has('fire'))
const ticks=clock.shots.filter(t=>t.hz===2350||t.hz===2700).map(t=>t[0]);assert(ticks.length>=4&&ticks.slice(1).every((t,i)=>Math.abs(t-ticks[i]-1)<.03),'a clock ticks at '+clock.shots)
assert(play([],1.5,['hit',{at:[1,0,1],energy:.3,substance:'glass',on:'stone',seed:5}]).words.has('hit')||play([],1.5,['hit',{at:[1,0,1],energy:.3,substance:'glass',on:'stone',seed:5}]).words.has('glass'),'a hit is not heard')
// 343 m a second.
const first=away=>play([],4,['thunder',{at:[0,0,away],length:3000,delay:0}]).shots.filter(t=>t.l&&t.l[1]>1).map(t=>t[0]).reduce((a,b)=>Math.min(a,b),99)
const near=first(300),far=first(900);assert(Math.abs(far-near-600/343)<.35,`thunder comes at ${near} and ${far}`)
assert.equal(covered({made:[{what:'thing:umbrella',at:[.1,0,0]}]},[0,1.6,0]),true);assert.equal(covered({made:[{what:'thing:umbrella',at:[3,0,0]}]},[0,1.6,0]),false)
console.log(`sound-made: the night ${nothing.level.toFixed(1)}, a fire at 2 m ${fire.level.toFixed(1)} dB(A), thunder after ${near.toFixed(2)} and ${far.toFixed(2)} s`)
