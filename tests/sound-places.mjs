// Six places, eyes closed: the crossing of Shibuya in the rain, a church in Paris, a canal in
// Venice, a mountain top, a room with a carpet, and the Moon. Played by the code of the page
// and measured: how loud, which colour, how long it rings, no clicks, nothing beyond the scale.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {attach,buildCity,street,detailView,trafficAt} from '../dist/streets.js'
import {places} from '../dist/places.js'
import {heightAt} from '../dist/ground.js'
import {interiors} from '../dist/interiors.js'
import {Engine} from '../dist/sound-engine.js'
import {Listener,phrases} from '../dist/sound-all.js'
import {octaves,meter,clicks,ringing,band} from './listen-fixture.mjs'
const rate=48000,wrong=[],holds=(ok,what)=>{if(!ok)wrong.push(what)},out=process.env.OUT
const base={type:6,seed:7,yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:.3,hour:12,date:'2026-06-16',rate:1}
const load=key=>attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url))))
function listen(name,s,{city={population:[]},seconds=2.5,moves,blow}={}){
 const e=new Engine(rate),h=new Listener(),n=Math.round(seconds*rate/128),L=new Float32Array(n*128),R=new Float32Array(n*128),l=new Float32Array(128),r=new Float32Array(128),t0=s.time,words=new Set(),map=places.get(s.key)
 let level=0,cost=0,top=0,said
 phrases.forget()
 for(let i=0;i<n;i++){
   if(i%19===0){
     s.time=t0+i*128/rate;moves?.(s,city)
     if(blow&&i===19*20)h.tell('hit',blow)
     const t=performance.now(),q=h.hear(s,{city,map,now:e.time,over:.0507});cost+=performance.now()-t
     level=q.level;top=Math.max(top,q.frame.voices.length);for(const [w] of q.heard)words.add(w);said=phrases.say(q.heard,q.level,i*128/rate)
     e.frame({...q.frame,on:true})
   }
   e.process(l,r);L.set(l,i*128);R.set(r,i*128)
 }
 // Back to pascal with the gain that it ended with.
 const half=L.subarray(rate>>1),x=half.map(v=>v/e.gain),a=octaves(x,rate),bad=clicks(half,rate),peak=Math.max(...[L,R].map(c=>c.reduce((m,v)=>Math.max(m,Math.abs(v)),0)))
 if(out){const w=new Float32Array(2*L.length);L.forEach((v,i)=>{w[2*i]=v;w[2*i+1]=R[i]});writeFileSync(`${out}/place-${name}.raw`,Buffer.from(w.buffer))}
 console.log(`${name}: ${level.toFixed(1)} dB(A), measured ${meter(x,rate).toFixed(1)}, octaves ${a.map(v=>v.toFixed(0)).join(' ')}, peak ${peak.toFixed(2)}, clicks ${bad.toFixed(1)}, ${top} voices, ${(cost/seconds/10).toFixed(1)} % for the hearing\n  "${said}" · ${[...words].join(', ')}`)
 holds(peak<=.9801&&peak>1e-4,name+' has a peak of '+peak);holds([...L,...R].every(Number.isFinite),name+' is not a number')
 return {level,mean:meter(x,rate),a,x,L,words,h,e,bad,said}
}
// 1. Shibuya in the rain, with everybody who is there.
load('tokyo')
const tokyo={...street('tokyo','tokyo'),rain:.8,forecast:2,time:0},crowd=buildCity(tokyo,detailView(tokyo))
crowd.population=trafficAt(tokyo,crowd)
const shibuya=listen('shibuya',tokyo,{city:crowd,moves:(s,c)=>{c.population=trafficAt(s,c)}})
// No measurement of this crossing was found: between a street of single cars and what ears should bear (assumed).
holds(shibuya.mean>58&&shibuya.mean<80,'Shibuya has '+shibuya.mean)
holds(shibuya.words.has('rain')||shibuya.words.has('downpour'),'no rain in Shibuya')
// 2. A church: quiet, and a clap rings for seconds.
load('paris')
const hall=(kind,w,d,top)=>({i:1,seed:77,X:0,Z:0,nx:0,nz:1,yaw:0,w:w/2,a:-w/2,b:w/2,d,top,y:0,kind,door:{u:0,half:.9,tall:2.3},opening:[w/2,2.6]})
const kinds=Object.entries(interiors),vault=kinds.find(([,r])=>r.hall?.roof==='vault'&&r.hall.arch==='pointed')?.[0]??kinds.find(([,r])=>r.hall?.roof==='vault')[0],soft=kinds.find(([k,r])=>/carpet/.test(r.floor)&&/hotel|lobby/.test(k))?.[0]??kinds.find(([,r])=>/carpet/.test(r.floor))[0]
const inside=(name,room,at)=>listen(name,{...base,key:'paris',target:at},{city:{population:[],rooms:[room]},seconds:4,blow:{at:[at[0]+1,.8,at[2]+3],energy:.4,substance:'oak',on:'marble',seed:3}})
const church=inside('church',hall(vault,16,34,14),[0,1.6,-16])
const room=inside('carpet',hall(soft,12,14,3.4),[0,1.6,-7])
// How much is left a second after the blow, against the moment of the blow.
const left=({L})=>{const p=(a,b)=>{let e=0;for(let i=a*rate|0;i<b*rate;i++)e+=L[i]**2;return e/(b-a)};return 10*Math.log10(p(1.9,2.1)/p(1,1.2))}
console.log('a second later',left(church).toFixed(1),left(room).toFixed(1))
holds(left(church)>left(room)+6,'a church rings no longer than a carpet')
// 44 empty churches in Switzerland: 35 dB(A) in towns, 23 in villages, each ± 4 to 7 (cited by Carvalho, University of Porto).
holds(church.level<45&&church.level>14&&room.level<45,'indoors is loud: '+church.level+' '+room.level)
// 3. Venice: water and no cars.
const g=load('venice'),venice={...street('venice','venice'),hour:9,time:0}
const canal=listen('venice',venice)
holds(!['car','traffic','lorry','bus'].some(w=>canal.words.has(w)),'cars in Venice');holds([...canal.words].some(w=>/lapping|gull|bell|boat|pigeon/.test(w)),'Venice does not sound of water: '+[...canal.words])
// 4. A mountain top: hardly anything but the wind.
// Nobody lives there and nothing is mapped: a camera high above the valley.
const top={...base,key:'none',overlook:true,wind:.6,target:[0,1.6,0]}
const high=listen('mountain',top)
holds(high.level<50&&high.a[0]>high.a[5],'the mountain is loud or shrill: '+high.level)
// 5. The Moon: no air, no sound but one's own.
const moon=listen('moon',{...base,key:'none',target:[0,1.7,0],air:0},{city:crowd,blow:{at:[0,0,3],energy:50,substance:'stone',seed:1}})
assert.deepEqual([...moon.words],['breath']);assert(moon.h.shots.length===0,'a blow is heard without air')
holds(shibuya.level>canal.level+8&&canal.level>high.level-15,'the places are alike')
assert.deepEqual(wrong,[])
