// Steam, breath, smoke, fire and fountains (dist/plumes.js): who has one, how far they
// reach, and that both kernels leave the picture alone when there is none.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach,tree} from '../dist/streets.js'
import {plumesOf,packPlumes,PLUMES,plumeAt,STEAM,SMOKE,FIRE,BREATH,JET} from '../dist/plumes.js'
for(const key of ['tokyo','nyc'])attach(key,JSON.parse(read(`dist/locations/${key}.json`)))
import kindsMade from '../dist/made-air.js'
import * as list from '../dist/made.js'
const at=(key,set)=>Object.assign(street(key),{rain:0,forecast:0,past:undefined},set),kinds=l=>[...new Set(l.map(q=>q[6]))]
// New York steams in June, Tokyo only in the frost.
const june=plumesOf(at('nyc'));assert(june.length&&kinds(june).every(k=>k===STEAM))
assert.equal(plumesOf(at('tokyo')).length,0)
const frost=at('tokyo',{date:'2026-01-20',hour:7,warmer:-8}),X=frost.target[0],Z=frost.target[2]
const people=[{x:X+2,z:Z,angle:1,seed:.3},{x:X+40,z:Z,angle:1,seed:.6},{x:X+3,z:Z,car:true,seed:.3}]
assert.equal(plumesOf(frost,{population:people}).filter(q=>q[6]===BREATH).length,1,'Only who is near shows a breath, and no car')
assert.equal(plumesOf(at('tokyo'),{population:people}).length,0,'Nobody sees a breath in June')
// Spray behind a car: on a wet street, when it hurries, and behind it.
const car=v=>[{car:true,x:X+6,z:Z,vx:v,vz:0,speed:v,seed:.4}],spray=(set,v)=>plumesOf(at('tokyo',set),{population:car(v)})
const wetRoad=spray({rain:1},13);assert.equal(wetRoad.length,2);assert(wetRoad.every(q=>q[0]<X+4),'the spray is behind the car')
assert(spray({rain:1},7)[0][5]<.6*wetRoad[0][5],'a slow car throws up less');assert.equal(spray({rain:1},2).length,0);assert.equal(spray({},13).length,0,'and none on a dry street')
// What somebody makes.
const made=(...list)=>at('tokyo',{made:list.map(([what,x],i)=>({id:i+1,what,at:[X+x,0,Z],turn:[0,0,0],size:1}))})
assert.deepEqual(kinds(plumesOf(made(['fire:campfire',4]))).sort(),[SMOKE,FIRE]);assert.deepEqual(kinds(plumesOf(made(['fountain:jet',4]))),[JET])
assert.equal(plumesOf(made(['thing:chair',4])).length,0)
assert.equal(plumesOf(made(...Array.from({length:30},(_,i)=>['smoke:plume',i]))).length,PLUMES)
// The words, and the picture of the kernel: finite, seen where it stands, the same at the
// same moment however one gets there, another one later.
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')));e.upload(tree([]),tree([]))
const view={yaw:Math.PI/2,pitch:0,target:[X,1.6,Z],lens:24,stop:16,time:12}
const picture=(s,time=12)=>{const c={...s,...view,time},a=pack(c);packPlumes(a,c);e.set(a);return e.batch(96,64,0,64,0,2).slice()}
const none=picture(made()),apart=(a,b)=>a.filter((v,i)=>Math.abs(v-b[i])>.004).length/a.length
for(const what of ['fire:campfire','smoke:plume','steam:vent','fountain:jet']){
 const s=made([what,5]),one=picture(s),later=picture(s,13.3)
 assert(one.every(Number.isFinite))
 const share=apart(one,none);console.log(what.padEnd(14),'covers',(100*share).toFixed(1)+' %')
 assert(share>.01&&share<.75,what+' covers '+share);assert(apart(one,later)>.003,what+' stands still')
 assert.deepEqual(picture(s),one)
}
// Behind the camera there is nothing to see.
assert.equal(apart(picture(made(['fire:campfire',-6])),none),0)
const a=pack(made());a.fill(7,plumeAt-6);packPlumes(a,made());assert(a.slice(plumeAt-6,plumeAt+8*PLUMES).every(v=>v===0))
// The wood and the basins stand on the ground, and a fire is a lamp of its own light.
for(const kind of kindsMade)for(const {name} of kind.names()){
 const r={id:1,what:kind.kind+':'+name,at:[0,0,0],size:2},A=kind.build(r)
 assert(A.every(q=>q.length===16&&q.every(Number.isFinite)),r.what)
 if(kind.kind==='fire'){const [l]=kind.lights(r);assert(l.length===7&&l[4]>2*l[6]&&A.length>1)}
}
// By name through the one list of what is made: found, placed, and its light is a lamp.
await list.ready(['fire','fountain','smoke','steam'])
for(const [said,what] of [['campfire','fire:campfire'],['geyser','fountain:geyser'],['wisp','smoke:wisp']])assert.equal(list.named(said)[0]?.what,what,said)
const night=made(),lamps=[];list.add(night,{what:'fire:bonfire',at:[X+4,0,Z]});list.lampsOf(night,(...q)=>lamps.push(q))
assert.equal(lamps.length,1,'a fire gives light');assert(plumesOf(night).some(q=>q[6]===FIRE))
console.log('Plumes')
