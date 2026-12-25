// The organ of a church: are they the hymns that they say, does the page play those notes, how loud is it
// in the nave and before the door, and when is it silent.
import assert from 'node:assert/strict'
import {Engine} from '../dist/sound-engine.js'
import {Hearing,causes} from '../dist/hearing.js'
import {organ,hymns,programme,pipes,LOUD,words} from '../dist/sound-organ.js'
import {dayOf} from '../dist/sound-calendar.js'
import {fft,meter,clicks} from './listen-fixture.mjs'
const rate=24000
causes.length=0;causes.push(organ)
const church={i:1,seed:77,X:0,Z:0,nx:0,nz:1,yaw:0,w:8,a:-8,b:8,d:34,top:14,y:0,kind:'church',open:true,door:{u:0,half:.9,tall:2.3},opening:[8,2.6]}
const map={lat:48.87,lon:2.29,buildings:[],roads:[],green:[],things:{}},city={population:[],rooms:[church]}
const base={type:6,key:'p',seed:7,target:[0,1.6,-16],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:10,date:'2026-06-16',rate:1}
function listen(seconds,more={}){
 const e=new Engine(rate),h=new Hearing(),s={...base,...more},n=Math.round(seconds*rate/128),x=new Float32Array(n*128),l=new Float32Array(128),r=new Float32Array(128),lines=new Set(),shots=[],levels=[];let cost=0,most=0
 for(let i=0;i<n;i++){
   if(i%22===0){s.time=i*128/rate;const q=h.hear(s,{city,map,now:e.time,over:.117});for(const [w] of q.heard)lines.add(w);shots.push(...q.frame.shots);levels.push(q.level)
     // The tones alone, without the air of the nave.
     e.frame({...q.frame,voices:[],drops:[],on:true,gain:1})}
   const t=performance.now();e.process(l,r);cost+=performance.now()-t;most=Math.max(most,e.shots.length);x.set(l,i*128)
 }
 return {x,lines,shots,levels,cost:cost/seconds/10,most}
}
// 1. The first notes as steps of the scale, as hymnals list their tunes.
const steps={ros:'5556553432',jubilo:'11134565',night:'56535653',wachet:'13555565',haupt:'51765452',freude:'5543215'},major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10]
const key={ros:5,jubilo:5,night:0,wachet:3,haupt:2,freude:4},small=new Set(['haupt','freude'])
for(const [name,want] of Object.entries(steps)){
 const tune=hymns[name].notes.filter(n=>n[3]===0).slice(0,want.length).map(n=>((small.has(name)?minor:major).indexOf((n[1]-key[name]+120)%12)+1)).join('')
 assert.equal(tune,want,hymns[name].name)
 // Four voices that end together, on the last chord.
 for(let v=0;v<4;v++){const last=hymns[name].notes.filter(n=>n[3]===v).at(-1);assert(Math.abs(last[0]+last[2]-hymns[name].long)<.6,name+': voice '+v+' ends at '+(last[0]+last[2]))}
 // The keys of an organ: pedals from C (36), manuals up to g (79) or more.
 assert(hymns[name].notes.every(n=>n[1]>=36&&n[1]<=84),name+' has a note without a key')
}
// 2. The first chord and the first notes of the tune in what the page plays.
const [first]=programme(dayOf('2026-06-16'),36000,77),hymn=hymns[first[0]]
const {x,lines,shots,levels,cost,most}=listen(24)
{
 const line=(t0,t1)=>{const n=16384,re=new Float64Array(n),im=new Float64Array(n),m=Math.min(n,Math.round((t1-t0)*rate)),from=Math.round(t0*rate);for(let i=0;i<m;i++)re[i]=x[from+i]*(.5-.5*Math.cos(2*Math.PI*i/m));fft(re,im);return hz=>{let best=0;for(let k=Math.round(hz*.985*n/rate);k<=hz*1.015*n/rate;k++)best=Math.max(best,re[k]**2+im[k]**2);return 10*Math.log10(best+1e-20)}}
 for(const [t,n,d] of hymn.notes.filter(q=>q[3]===0&&q[2]>.5&&q[0]<20).slice(0,8)){const p=line(t+.12,t+d),f=440*2**((n-69)/12),own=p(f),beside=Math.max(p(f*2**(1/12)),p(f/2**(1/12)));assert(own>beside+5,'note '+n+' at '+t+': '+own+' beside '+beside)}
}
// 3. How loud, without clicks, and what the ear is told of it.
const ear=l=>10*Math.log10(l.reduce((n,v)=>n+10**(v/10),0)/l.length),loud=meter(x.subarray(rate*4,rate*22),rate),after=10+(hymn.long+3)/3600
const full=listen(20,{hour:after}),second=meter(full.x.subarray(rate*4,rate*19),rate)
assert(Math.abs(loud-LOUD[0])<1.5&&Math.abs(second-LOUD[1])<1.5,'in the nave '+loud+' and '+second)
assert(Math.abs(ear(levels.slice(30))-loud)<3,'the ear is told '+ear(levels.slice(30))+' of '+loud)
assert(clicks(x,rate)<12&&clicks(full.x,rate)<12,'clicks')
assert(lines.has(first[0])&&words[first[0]].includes(hymn.name),'no line');assert.equal(pipes(church).every(Number.isFinite),true)
// 4. Before the door: weaker than inside, and weaker still where the door is shut again.
const at=z=>{const o=listen(7,{target:[0,1.6,z],hour:after});return meter(o.x.subarray(rate*3),rate)},[near,far]=[at(3),at(9)]
assert(near<second-6&&near>second-25,'at the open door '+near);assert(far<near-15,'it goes through the shut door: '+far)
// 5. When. Nothing early, nothing on Good Friday, and Silent Night begins with the first second of Christmas.
const plays=(d,h)=>programme(dayOf(d),h*3600,77),[night]=plays('2026-12-25',.001)
assert.deepEqual([night[0],night[1]],['night',0])
for(const [d,h] of [['2026-06-16',8.5],['2026-04-03',10.5],['2026-04-03',16]])assert.equal(plays(d,h).length,0,d+' at '+h)
assert(plays('2026-12-10',16).every(q=>['wachet','ros'].includes(q[0])));assert(plays('2026-03-10',16).every(q=>['haupt','jesu'].includes(q[0])))
// The first chord of the day and of Christmas has all its voices.
for(const [date,hour,key] of [['2026-06-16',10,first[0]],['2026-12-24',24,'night']]){
 const o=listen(2.4,{date,hour:hour-1/3600}),begin=o.shots.filter(q=>Math.abs(q.at-1)<.15).map(q=>q.tones[0][0]).sort((a,b)=>a-b),want=hymns[key].notes.filter(n=>n[0]===0).map(n=>440*2**((n[1]-69)/12)).sort((a,b)=>a-b)
 assert(begin.length===4&&begin.every((f,i)=>Math.abs(f/want[i]-1)<.003),'the first chord on '+date+': '+begin)
}
// It is still when midnight comes.
for(let h=23.5;h<24;h+=.01)for(const q of plays('2026-12-24',h))assert(q[1]+hymns[q[0]].long<86400-3,q[0]+' runs into midnight')
// Two pieces never overlap.
let still=0
for(let h=10;h<12;h+=.01){const list=plays('2026-06-16',h);if(!list.length)still++;for(let i=1;i<list.length;i++)assert(list[i][1]>=list[i-1][1]+hymns[list[i-1][0]].long+2)}
assert(still<30,'it is still for '+still+' of 200 moments')
console.log('organ: seven hymns, '+loud.toFixed(1)+' and '+second.toFixed(1)+' dB(A) in the nave, '+near.toFixed(1)+' before the open door, '+far.toFixed(1)+' before the shut one, '+full.cost.toFixed(1)+' % of a core')
