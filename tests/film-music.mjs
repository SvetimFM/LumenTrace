// The sound of a film belongs to its cuts: a beat and a new chord fall on every one of them, the
// file gets as many samples as its pictures last, and the same film sounds the same again.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {soundOf,music,cutsOf,paceAt,street as heard} from '../dist/film-sound.js'
import {Hearing} from '../dist/hearing.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {pulse,loudness} from '../dist/score.js'
const eye={from:[0,1.6,0],to:[1,1.6,0]},aim={from:[0,1.6,20],frame:[.5,.5]}
const mood={hour:19,people:.5,traffic:.4,lat:45.4,lon:12.3},seconds=20,seed=5,{beats}=pulse({seconds,seed,mood}),n=beats.length
const cuts=[.21,.36,.49,.6].map(f=>Math.round(beats[Math.round(f*n)]*24)/24),edges=[0,...cuts,seconds]
const shots=edges.slice(0,-1).map((at,i)=>({kind:'wide',at,long:edges[i+1]-at,time:100+at,rate:i===3?.5:1,lens:[35,35],stop:5.6,eye,aim,seed:i,hand:0,...i===4&&{day:{hours:4,wait:.5,haste:3}}}))
const film={shots,seconds,seed,mood,aspect:1.5,ev:0}
assert.deepEqual(cutsOf(film),cuts)
const m=music(film)
for(const t of cuts){
 assert(m.beats.some(b=>Math.abs(b-t)<.02),'no beat on the cut at '+t)
 assert(m.chords.some(c=>Math.abs(c.time-t)<.02),'no new chord on the cut at '+t)
}
// The world: at its own pace, at half of it, and hurrying while the hours pass.
assert(Math.abs(paceAt(film,1)-1)<1e-6);assert(Math.abs(paceAt(film,(edges[3]+edges[4])/2)-.5)<1e-6);assert(paceAt(film,edges[4]+.8*shots[4].long)>2)
const a=await soundOf(film,{key:'nowhere'},{}),b=await soundOf(film,{key:'nowhere'},{})
assert.equal(a.sampleRate,48000);assert(a.channels.length===2&&a.channels.every(x=>x.length===seconds*48000))
assert.deepEqual(a.channels[0].subarray(0,96000),b.channels[0].subarray(0,96000))
assert(a.channels[0].every(v=>Math.abs(v)<=1)&&Math.abs(loudness(a.channels)+16)<2,'as loud as other films: '+loudness(a.channels))
assert(a.channels[0].subarray(-480).every(v=>Math.abs(v)<.01),'it ends in silence')

// The street under it, heard along the way of the camera: full in the morning, the same again,
// without the steps of somebody who is not there, and gone with the last picture.
const key='venice',g=attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url)))),s=street(key,key,'2026-06-14',11),city=buildCity(s,detailView(s))
const y=s.target[1],go={from:s.target,to:[s.target[0]+3,y,s.target[2]]},there={from:[s.target[0],y,s.target[2]+20],frame:[.5,.5]}
const short={seed:3,mood,aspect:1.5,ev:0,seconds:3,shots:[{kind:'wide',at:0,long:1.5,time:9,rate:1,lens:[35,35],stop:5.6,eye:go,aim:there,seed:1,hand:0},{kind:'wide',at:1.5,long:1.5,time:10.5,rate:1,lens:[35,35],stop:5.6,eye:{from:go.to,to:go.to},aim:there,seed:2,hand:0}]}
const rms=(x,a,b)=>Math.hypot(...x.subarray(a*48000,b*48000).filter((_,i)=>i%8===0))/Math.sqrt((b-a)*6000)
const own=Hearing.prototype.own
let steps=0
Hearing.prototype.own=function(...a){steps++;return own.apply(this,a)}
const one=await heard(short,s,city),two=await heard(short,s,city)
Hearing.prototype.own=own
assert.equal(steps,0,'the camera has feet')
assert(one.channels.every(x=>x.length===3*48000&&x.every(Number.isFinite)))
assert(rms(one.channels[0],.4,1.4)>1e-4,'the street is silent: '+rms(one.channels[0],.4,1.4))
assert.deepEqual(one.channels[0],two.channels[0],'the same film, another sound')
assert(one.channels[0].subarray(-240).every(v=>Math.abs(v)<.001),'it breaks off')
// It is in the file, not only written.
const full=await soundOf(short,s,city,{}),bare=await soundOf(short,{key:'nowhere'},{})
assert(full.channels[0].some((v,i)=>Math.abs(v-bare.channels[0][i])>1e-3),'the file has no street')
console.log('A film sounds of its cuts and of its street, to the sample and the same again.')
