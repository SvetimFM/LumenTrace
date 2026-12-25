import {cityLimit,treeWords} from '../dist/budget.js'
import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,buildCity,attach,moving} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {geometryID,mesh,advance,scheduled} from '../dist/stream.js'
import {engine,pack,generate} from '../dist/world.js'
import {generateField} from '../dist/field.js'
import {bindWorld,seattle,universe,garden} from '../dist/continuum.js'
import {seedBlooms,waterfront,bloomPoint,beePoint,bloomHit,seasonalLandscape,catchment} from '../dist/seasons.js'
import {subjectBase} from '../dist/subjects.js'
import {pollinatorPose,stepGarden} from '../dist/garden.js'
import {inside} from '../dist/mapdata.js'

const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps,a+' ≠ '+b)
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
for(const [kind,seed] of [['canyon',7396],['alpine',8322]]){
 const run=new Set()
 for(let i=0;i<366;i++){
   const date=new Date(Date.UTC(2028,0,i+1)).toISOString().slice(0,10)
   const a=catchment(seed,date,kind)
   near(a.capacity*.5+a.precipitation,a.snow+a.soil+a.ground+a.storage+a.evaporation+a.outlet)
   for(const k of ['snow','soil','ground','melt','inflow','storage','drain'])assert(a[k]>=0)
   assert(a.moisture>=0&&a.moisture<=1)
   run.add(Math.round(a.drain))
 }
 assert(run.size>5)
 const date='2026-06-14',s={date,seed},base=generateField(kind,seed),copy=structuredClone(base)
 const a=seasonalLandscape(base,s),b=seasonalLandscape(generateField(kind,seed,192,-192),s)
 assert.deepEqual(a,seasonalLandscape(base,s))
 assert.deepEqual(base,copy)
 assert.notDeepEqual(a.water,seasonalLandscape(base,{...s,date:'2026-01-14'}).water)
 assert(a.water.some(([t])=>t==='stream'))
 assert.deepEqual(a.hydro,b.hydro)
 for(let x=-120;x<220;x++)for(let z=-170;z<190;z+=4){
   const wet=(g,x,z)=>g.water.some(([,p])=>inside(x-g.ox,z-g.oz,p))
   assert.equal(wet(a,x,z),wet(b,x,z),'Flow across the tile boundary')
 }
}
const g=attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const type=read('dist/type.bin')
const shore=seed=>{
 const w=seattle(universe(seed))
 const s=bindWorld(street('seattle','Seattle waterfront',w.date,w.hour),w)
 s.seed=w.seed
 return Object.assign(s,waterfront(s))
}
const fail=()=>{throw Error('Unexpected remote request')}
for(const seed of [8322,1,16000000,73097]){
 const s=shore(seed)
 assert.equal(geometryID(s),geometryID({...s,continuum:null}))
 assert.notEqual(geometryID(s),geometryID(shore(seed===1?2:1)))
 const walk=buildCity(s),grid=barriers(walk.static)
 if(seed===8322){
   assert.deepEqual((await mesh(s,g)).static,walk.static)
   assert.deepEqual((await mesh({...s,continuum:null},g)).static,walk.static,'original Seattle link')
 }
 const start=waterfront(s),end=waterfront(s,'flower')
 assert(dist(start.target,end.target)>39)
 const pos=start.target.slice()
 for(let j=0;j<80;j++){
   const [x,,z]=end.target.map((v,i)=>(v-start.target[i])/80)
   move(grid,pos,x,z,walk)
   near(pos[0],start.target[0]+x*(j+1))
   near(pos[2],start.target[2]+z*(j+1))
   assert(g.green.some(([,p])=>inside(pos[0],pos[2],p)))
   assert.equal(advance({...s,target:pos},undefined,fail),false)
 }
 for(const mode of ['walk','flower','bee']){
   Object.assign(s,waterfront(s,mode))
   const c=mode==='walk'?walk:buildCity(s)
   assert(c.static.length<=treeWords(cityLimit)&&c.stats.plants<=2400)
   for(const t of (mode==='walk'?[0,3,7]:[0])){
     s.time=t
     const b=moving(s,c)
     checkActors(b)
     e.upload(c.static,b,type);e.set(pack(s))
     const hit=e.pick(160,90,320,180)
     assert(bloomHit(s,hit),'Opening occlusion · '+mode+' · '+seed+' · '+t+' · '+hit)
     assert(e.batch(24,14,0,14,0,1).every(x=>x>=0&&Number.isFinite(x)))
   }
   s.time=0
 }
 assert.notDeepEqual(bloomPoint(s),bloomPoint({...s,time:.9}))
 assert.deepEqual(beePoint(s),beePoint({...s}))
 for(let i=0;i<3;i++){
   const t={...s,time:3.6*i}
   assert(dist(beePoint(t),bloomPoint(t,i))<.025)
   assert(dist(beePoint({...t,time:t.time+2.84}),bloomPoint(t,i))>.1)
 }
}
// Transform the actual macro pollinator back into the waterfront frame.
// Includes a full feeding cycle, camera handoff, wind and a live Verlet step.
for(const wind of [0,.46,2.5]){
 const w=garden(universe(8322,{wind}))
 const study=bindWorld(generate(7,w.seed),w),base=subjectBase(study)
 const {yaw}=waterfront({...study,wind:0}),c=Math.cos(yaw),b=Math.sin(yaw)
 const anchor=bloomPoint({...study,wind:0})
 for(let frame=0;frame<=972;frame+=1.5){
   const t=study.time=frame/90
   const {points,steps}=seedBlooms(study,base)
   assert.equal(steps,Math.ceil(frame))
   const [x,y,z]=pollinatorPose(base,points,t)
   const u=x+.026,v=y-.008
   const off=[u*c+z*b,v,-u*b+z*c]
   near(dist(off.map((q,i)=>q+anchor[i]),beePoint(study)),0,1e-6)
 }
 stepGarden(study,base,1/90)
 near(study.time,973/90)
}
// Extended walks may stream. Return to the same address with props intact.
const s=shore(8322)
s.target[0]=-256
s.objects=[{x:-151,y:1,z:-228}]
const remote=async job=>({...job,roads:[],buildings:[],green:[],water:[]})
assert.equal(advance(s,undefined,remote),false)
await scheduled(s).ready
assert(advance(s,undefined,remote))
assert(s.key.startsWith('pin-'))
s.target[0]=-241-s.ox
assert(advance(s,undefined,fail))
assert.equal(s.key,'seattle')
near(s.target[0],-241)
near(s.objects[0].x,-151)
near(s.objects[0].z,-228)
console.log('Daily catchment balance, canonical shores, 40 m offline walk, re-entry, 4 seeds, 3 center-ray poses and bee flight passed.')
