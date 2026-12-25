// The siren of an ambulance: the two notes of its country, higher when it comes than when it goes,
// as loud as the standard asks, silent for whoever has no blue light on.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Listener} from '../dist/sound-all.js'
import {onCall,sounding} from '../dist/sound-sirens.js'
import {record,meter,clicks,fft} from './listen-fixture.mjs'
const rate=48000,QUIET=.004,N=8192
const base={type:6,key:'none',seed:7,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1}
const PARIS={lat:48.86,lon:2.35},TOKYO={lat:35.66,lon:139.7},BERLIN={lat:52.5,lon:13.4}
const place=q=>({...q,buildings:[],roads:[[7,[0,0,1,1]]],green:[],things:{}})
function drive(where,{name='ambulance',seed=8,from=-100,side=3.5,v=0,seconds=3}={}){
 const e=new Engine(rate),h=new Listener(),s={...base},said=[]
 const car=t=>({car:true,seed,x:side,z:from+v*t,vx:0,vz:v,speed:v,row:{name}})
 const [x]=record(e,seconds,(i,e)=>{
   if(i%28)return
   s.time=i*128/rate
   const {frame,heard}=h.hear(s,{city:{population:[car(s.time)]},map:place(where),now:e.time,over:28*128/rate})
   said.push(...heard.filter(q=>q[0]==='siren'))
   e.frame({...frame,on:true,gain:QUIET})
 })
 return {x,said}
}
// The strongest frequencies between 350 and 1100 Hz, one for each tenth of a second.
function notes(x,low=350,high=1100){
 const out=[]
 for(let at=0;at+N<=x.length;at+=rate/10){
   const re=Float64Array.from({length:N},(_,i)=>x[at+i]*(.5-.5*Math.cos(2*Math.PI*i/N))),im=new Float64Array(N);fft(re,im)
   let best=0,k=0;for(let j=Math.ceil(low*N/rate);j<high*N/rate;j++){const e=re[j]**2+im[j]**2;if(e>best){best=e;k=j}}
   out.push(k*rate/N)
 }
 return out
}
assert(onCall({seed:2,row:{name:'ambulance'}}));assert(!onCall({seed:2,row:{name:'saloon'}}))
// Tokyo: 960 and 770 Hz, .65 s each (Tokyo Fire Department); between 90 and 120 dB at 20 m (Japanese law).
// Paris and Berlin only have to play the notes that they are given.
const has=(list,hz,by=8)=>list.filter(f=>Math.abs(f-hz)<=by).length>=list.length*.2
const paris=notes(drive(PARIS,{from:-20}).x,350,700);assert(has(paris,435)&&has(paris,651),'Paris: '+paris)
const berlin=notes(drive(BERLIN,{from:-20}).x,350,700);assert(has(berlin,440)&&has(berlin,585),'Berlin: '+berlin)
const tokyo=notes(drive(TOKYO,{from:-20}).x,700,1100);assert(has(tokyo,770)&&has(tokyo,960),'Tokyo: '+tokyo)
// Doppler, 20 m/s: 960 Hz comes with 1019 and goes with 907.
const comes=notes(drive(TOKYO,{from:-120,v:20}).x,700,1100),goes=notes(drive(TOKYO,{from:40,v:20}).x,700,1100)
assert(has(comes,960*343/323)&&has(goes,960*343/363),'it comes with '+comes+' and goes with '+goes)
// 40 m before the horn it has 6 dB less than the 90 dB at 20 m that Japan asks for; beside it no more than an ear should have.
const level=q=>meter(q.x.subarray(rate/2),rate)-20*Math.log10(QUIET),near=drive(BERLIN,{from:-3.5,side:.01,v:.2,seconds:2}),loud=level(near)
const far=level(drive(BERLIN,{from:-40,side:.01,v:.2,seconds:2}));assert(far>83.5&&far<91,'40 m before the horn '+far)
assert(loud<88,'beside it '+loud);assert(near.said.length>5)
assert(clicks(near.x,rate)<60,'clicks '+clicks(near.x,rate))
const off=Array.from({length:40},(_,i)=>i+.15).find(q=>!onCall({seed:q,row:{name:'ambulance'}}))
assert.equal(drive(BERLIN,{seed:off,from:-20,seconds:.5}).said.length,0,'a siren without its light')
assert.equal(Array.from({length:55},(_,t)=>sounding({seed:2},t)).filter(Boolean).length,14,'it never stops');assert(!sounding({seed:8},0,3),'it wakes the town')
// Horns: a car that stands in New York honks once or twice a minute, one in Tokyo hardly ever, one that drives never.
function honks(where,speed=0,minutes=10){
 const h=new Listener(),s={...base},at=new Set();let shots=0
 for(let t=0;t<minutes*60;t+=.1){s.time=t;const {frame,heard}=h.hear(s,{city:{population:[{car:true,seed:3,x:20,z:0,speed,row:{name:'saloon'}}]},map:place(where),now:t,over:.1});if(heard.some(q=>q[0]==='horn')){at.add(t);const q=frame.shots.filter(q=>q.tones.length>9);shots+=q.length;for(const w of q)assert(w.at>=t-.01&&w.at<t+1.5&&w.note<1)}}
 assert(shots>=at.size);return at.size/minutes
}
const ny=honks({lat:40.75,lon:-73.98});assert(ny>.8&&ny<2.6,'New York honks '+ny);assert(honks(TOKYO)<.2);assert.equal(honks({lat:40.75,lon:-73.98},8,3),0)
console.log('horns: New York',ny,'a minute')
console.log('sirens: Tokyo comes with',Math.max(...comes).toFixed(0),'and goes with',Math.max(...goes.filter(f=>f<1000)).toFixed(0),'Hz,',far.toFixed(1),'dB(A) at 40 m,',loud.toFixed(1),'beside it')
