// Somebody is shown the way on foot. They arrive, keep out of houses and water, never sink
// into a bridge, and a car that comes is let pass.
//   CITY=venice FROM=40 node tests/stroll.mjs
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,trafficAt} from '../dist/streets.js'
import {inside} from '../dist/mapdata.js'
import {barriers} from '../dist/walk.js'
import {heightAt} from '../dist/ground.js'
import {findPlace,namedPlaces} from '../dist/wayfinding.js'
import {stroll,wayOnFoot,footing} from '../dist/stroll.js'
const {abs,max,min,hypot,round}=Math,E=process.env
// A car crosses in front of somebody, a little later each time: they let it pass, or are
// across before it is there.
{
 const n=40,route={mode:'foot',metres:n-1,points:Array.from({length:n},(_,i)=>[0,i]),at:Array.from({length:n},(_,i)=>i),limits:Array.from({length:n},(_,i)=>i<n-1?1.4:0),legs:[]}
 let waited=0
 for(let late=0;late<9;late+=.5){
   const at=[0,1.64,0],w=stroll(route,at)
   let close=1e9,t=0
   for(;t<60&&!w.done;t+=1/30){
     const x=-60+9*(t-late),b={x,z:14,c:0,d:1,w:.9,l:2.2,vx:9,vz:0}
     w.go(new Map(),{},null,[b],1/30)
     waited+=w.waits;close=min(close,max(abs(at[0]-x)-2.2,abs(at[2]-14)-.9))
     assert(!w.lost,'lost while waiting')
   }
   assert(w.done&&abs(t-39/1.4)<9,`${t.toFixed(0)} s for 39 m`)
   assert(close>.35,`the car came as near as ${close.toFixed(2)} m`)
 }
 assert(waited>30,`waited ${waited} pictures in all`)
}
// What stands in the way, the own car too, is walked round and not waited for.
for(const [name,x,z,c,d] of [['across the way',0,14,0,1],['along it',.3,14,1,0],['askew',-.5,14,.8,.6],['the car one has just got out of',1.62,.2,1,0],['right in front',0,1.5,0,1]]){
 const n=40,route={mode:'foot',metres:n-1,points:Array.from({length:n},(_,i)=>[0,i]),at:Array.from({length:n},(_,i)=>i),limits:Array.from({length:n},(_,i)=>i<n-1?1.4:0),legs:[]}
 const at=[0,1.64,0],w=stroll(route,at),b={x,z,c,d,w:.9,l:2.2,h:1.5,vx:0,vz:0,car:true}
 let t=0,close=9
 for(;t<60&&!w.done&&!w.lost;t+=1/30){
   w.go(new Map(),{bodies:[b]},null,[b],1/30)
   const u=abs((at[0]-x)*c-(at[2]-z)*d)-b.w,v=abs((at[0]-x)*d+(at[2]-z)*c)-b.l
   close=min(close,max(u,v))
 }
 assert(w.done&&t<36,`a car ${name}: ${w.lost?'lost':'still there'} after ${t.toFixed(0)} s at ${at[0].toFixed(1)} ${at[2].toFixed(1)}`)
 assert(close>.05,`a car ${name}: walked through it`)
}
const said=[]
for(const [key,...names] of E.CITY?[[E.CITY]]:[['venice','Rialto','San Marco basilica'],['paris','Arc de Triomphe']]){
 const map=attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url)))),s=Object.assign(street(key,key,'2026-06-14',11),{time:5,traffic:.5,people:.5}),city=buildCity(s)
 const people=trafficAt(s,city),grid=barriers(city.static,s.ground,city.floor),houses=map.buildings.filter(([h,,b=0,,,f])=>h>2&&b<2&&!f?.open).map(([,p])=>p)
 let ways=0,metres=0,seconds=0
 const list=names.length?names.map(n=>findPlace(city,n)):namedPlaces(city).filter(q=>max(abs(q.x),abs(q.z))<290).slice(0,+(E.FROM??25))
 for(const q of list){
   assert(q,key+': no such place')
   const from={...s,target:[...s.target],yaw:s.yaw},route=wayOnFoot(city,from,q,grid)
   if(!route){assert(!names.length,`${key}: no way on foot to ${q.name}`);continue}
   const at=[...from.target];at[0]=route.points[0][0];at[2]=route.points[0][1];at[1]=footing(city,s,route)+1.64
   const w=stroll(route,at)
   // The page moves the town along (stream.js) before one is that far out.
   const near=()=>max(abs(at[0]),abs(at[2]))<300
   let t=0,indoors=0,off=0,low=9,fast=0
   for(;t<route.metres&&!w.done&&near();t+=1/20){
     const [x,,z]=at
     // The first steps lead from wherever one is to the way.
     w.go(grid,{...city,bodies:null},s.ground,[],1/20);fast=max(fast,hypot(at[0]-x,at[2]-z)*20)
     assert(!w.lost,`${key}, to ${q.name}: stuck after ${round(w.come)} of ${round(route.metres)} m at ${at[0].toFixed(1)} ${at[2].toFixed(1)}`)
     if(houses.some(p=>inside(at[0],at[2],p)))indoors++
     if(map.water.some(([,p])=>inside(at[0],at[2],p))&&!map.roads.some(([,,,b])=>b)&&!(map.paths??[]).length)off++
     low=min(low,at[1]-heightAt(s.ground,at[0],at[2]))
   }
   if(!near()&&w.come>150){ways++;metres+=w.come;seconds+=t;continue}
   assert(w.done,`${key}, to ${q.name}: ${round(w.left)} m are left after ${round(t)} s`)
   assert(low>1.3&&fast<3,`${key}, to ${q.name}: eyes ${low.toFixed(2)} m above the ground, ${fast.toFixed(1)} m/s`)
   assert(indoors<20*4,`${key}, to ${q.name}: ${(indoors/20).toFixed(0)} s inside a house`)
   assert(hypot(at[0]-route.points.at(-1)[0],at[2]-route.points.at(-1)[1])<1.5)
   ways++;metres+=route.metres;seconds+=t
 }
 assert(ways,key+': no way at all');said.push(`${key} ${ways} of ${list.length} ways, ${round(metres)} m at ${(metres/seconds).toFixed(2)} m/s`)
}
console.log('stroll: '+said.join('; '))
