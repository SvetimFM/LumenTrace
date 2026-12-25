// Somebody who rides through a town is told of what is famous when it can be seen: once, on
// the right side, and not through a house. The rays here are walked step by step.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach} from '../dist/streets.js'
import {sightFrom,sideOf} from '../dist/sights.js'
import {famousIn} from '../dist/famous.js'
const {hypot,PI,atan2}=Math
const map=key=>attach(key,JSON.parse(read(new URL(`../dist/locations/${key}.json`,import.meta.url))))
const inside=(x,z,p)=>{let on=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i+1]>z!==p[j+1]>z&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])on=!on;return on}
// yaw 0 looks along +z, and +x is then on the left.
assert.equal(sideOf(0),'Ahead');assert.equal(sideOf(PI/2),'On the left');assert.equal(sideOf(-PI/2),'On the right');assert.equal(sideOf(PI),'Behind you');assert.equal(sideOf(2*PI+.1),'Ahead')
const said=[]
for(const key of ['paris','venice','london']){
 const g=map(key),houses=g.buildings.filter(([h,p,b=0,,,f])=>h>2&&b<=2.5&&!f?.open&&p?.length>5),all=famousIn(g)
 let told=0,hidden=0,wrong=0
 for(let x=-290;x<=290;x+=29)for(let z=-290;z<=290;z+=29){
   if(houses.some(([,p])=>inside(x,z,p)))continue
   const q=sightFrom(g,{x,z,up:1.6,yaw:0})
   if(!q){hidden++;continue}
   told++
   const it=all.find(a=>a.id===q.id),d=hypot(it.x-x,it.z-z)
   assert(it.high/d>.15,`${q.name} from ${Math.round(d)} m is too small to be shown`)
   assert.equal(q.side,sideOf(atan2(it.x-x,it.z-z)))
   // The other way to look: along the line to its upper part, half a metre at a time.
   const reach=Math.min(.9,(it.foot.r??hypot(it.foot.w??0,it.foot.l??0)/2)/d)
   if(it.foot.p)continue
   for(let t=0;t<1-reach-.01;t+=.5/d){const X=x+(it.x-x)*t,Z=z+(it.z-z)*t,Y=1.6+(it.high*.85-1.6)*t;if(houses.some(([h,p])=>Y<h-1&&inside(X,Z,p))){wrong++;break}}
 }
 assert(told>5,key+': nobody is told of anything');assert(wrong<=told*.02,`${key}: ${wrong} of ${told} are told of something behind a house`)
 said.push(`${key} ${told} of ${told+hidden} places`)
}
const g=map('paris'),seen=new Set(),first=sightFrom(g,{x:0,z:120,up:1.6,yaw:PI},seen)
assert.equal(first.name,'Arc de Triomphe');assert(first.note.length>20)
seen.add(first.id);assert.notEqual(sightFrom(g,{x:0,z:120,up:1.6,yaw:PI},seen)?.id,first.id,'said twice')
assert.equal(sightFrom(g,{x:20,z:20,up:250,yaw:0},new Set(['eiffel-tower']))?.side,'Below you')
console.log('sights: '+said.join(', '))
