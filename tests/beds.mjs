import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {spots} from '../dist/mapdata.js'
import {street,buildCity,attach,moving} from '../dist/streets.js'
import {fields,generateField,frameField} from '../dist/field.js'
import {waterfront,habitatView,hasWorker,nearbyHabitat,findHabitat,seedBlooms,beePoint} from '../dist/seasons.js'
import {frameBasis} from '../dist/stage.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {engine,pack,generate,filmScale} from '../dist/world.js'
import {universe,seattle,bindWorld,descend,here,cell,waterfrontOffset} from '../dist/continuum.js'
import {pollinatorPose} from '../dist/garden.js'
import {subjectBase} from '../dist/subjects.js'

const e=engine(new WebAssembly.Module(read('dist/lens.wasm'))),font=read('dist/type.bin')
const lands=fields.filter(f=>!['drop','orbit'].includes(f.id))
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const test=(s,shore=false)=>{
 const c=buildCity(s),p=nearbyHabitat(s,c)
 assert(p&&!p.waterfront,s.key+' has a nearby independent bed')
 assert.equal(nearbyHabitat(s,c,p.distance-.1),null)
 assert(hasWorker(s,p))
 for(const bad of [{wildlife:0},{weather:1},{alt:-1},{rain:1}])assert(!hasWorker({...s,...bad},p))
 assert(c.stats.plants<=2400)
 if(shore){
   assert(p.distance>5.5&&p.distance<6.1)
   assert(c.habitat.patches.some(q=>q.waterfront))
   const diff=p.anchor.map((x,j)=>x-s.target[j])
   const [f,r,u]=frameBasis(s).map(axis=>axis.reduce((n,v,i)=>n+diff[i]*v,0))
   const k=filmScale(s,1280,720)/f
   const x=640+r*k,y=360-u*k
   assert(x>640&&x<1100&&y>320&&y<610)
   e.upload(c.static,moving(s,c),font);e.set(pack(s))
   assert.equal(findHabitat(s,c,e.pick(x,y,1280,720))?.id,p.id)
 }
 for(const mode of ['flower','bee']){
   const frame={...s,...habitatView(s,p,mode)}
   const active=buildCity(frame),buf=moving(frame,active)
   checkActors(buf)
   e.upload(active.static,buf,font);e.set(pack(frame))
   const hit=e.pick(160,90,320,180)
   assert.equal(findHabitat(frame,active,hit)?.id,p.id,s.key+' '+mode+' center pick')
   if(mode==='bee')assert([85,86].includes(hit[9]),s.key+' worker')
   assert.equal(findHabitat(frame,active,[-1,1,hit[2],hit[3],hit[4],7,0,0,1,84]),null)
 }
 return p
}
for(const [name,key] of spots){
 attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
 const s=street(key,name,'2026-06-14',12)
 test(s)
 if(key==='seattle'){
   const w=seattle(universe(8322))
   const s=bindWorld(street(key,name),w);s.seed=w.seed
   Object.assign(s,waterfront(s))
   test(s,true)
 }
}
for(const biome of ['sea','forest']){
 const home={lat:46,lon:-128,biome}
 attach(biome,syntheticTile({home,seed:1818}))
 const s=street(biome,biome,'2026-06-14',12)
 Object.assign(s,{target:[0,1.62,0],seed:1818,home,traffic:0,people:0})
 if(biome==='sea')assert.equal(buildCity(s).habitat,null)
 else test(s)
}
for(const {id,seed} of lands){
 function field(ox,oz){
   const k=[id,ox,oz].join('/')
   attach(k,generateField(id,seed,ox,oz))
   const s=frameField(street(k,id,'2026-06-14',12),id)
   return Object.assign(s,{seed,ox,oz})
 }
 const s=field(0,0)
 test(s)
 const shifted=field(192,192)
 s.target=[195,1.62,180];shifted.target=[3,1.62,-12]
 const a=buildCity(s),b=buildCity(shifted)
 const p=nearbyHabitat(s,a,40),q=nearbyHabitat(shifted,b,40)
 assert(p&&q)
 assert.deepEqual(p,q)
 assert.deepEqual(a.habitat.patches,b.habitat.patches)
 const world=descend(here(s),'flower',p.id,cell(p.anchor))
 const macro=bindWorld(generate(7,world.seed),world),base=subjectBase(macro)
 // The anchored worker remains in the same place, within a micron,
 // through a scene change, feeding, midflight and camera rebasing.
 for(const t of [0,1,2.6,3.6,5.8,7.2,9.6]){
   macro.time=s.time=shifted.time=t
   const {points}=seedBlooms(macro,base)
   const local=waterfrontOffset(pollinatorPose(base,points,t))
   const absolute=p.anchor.map((x,i)=>x+local[i])
   assert(dist(absolute,beePoint(s,p))<1e-6)
   assert(dist(beePoint(shifted,q),absolute.map((x,i)=>x-(i===1?0:192)))<1e-6)
 }
}
console.log('Ground-to-macro pollinators across six cities and four landscapes, seasonal visibility, landing, picks, tile continuity and flight passed.')
