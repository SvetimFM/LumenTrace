import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {buildCity,attach,places,cameraTree,moving} from '../dist/streets.js'
import {terrarium,shifted,sampleLayer,reliefAt,mountains} from '../dist/relief.js'
import {generateField,fields} from '../dist/field.js'
import {overlooks} from '../dist/overlooks.js'
import {district} from '../dist/district.js'
import {fieldDestination,advance,scheduled,takeMesh,overlookDestination} from '../dist/stream.js'
import {linkTo,route,restoreLink} from '../dist/share.js'
import {sceneWords,solidLimit} from '../dist/budget.js'
import {formats,engine,pack} from '../dist/world.js'
const base='https://svetimfm.github.io/LumenTrace/'
const near=(x,y,r=.00001)=>assert.ok(Math.abs(x-y)<r,x+' ≠ '+y)
assert.equal(terrarium(128,0,0),0)
assert.equal(terrarium(127,255,128),-.5)
assert.equal(terrarium(140,9,64),3081.25)
let [a,b]=shifted(0,179.9997,192,192)
assert.ok(b< -179&&a>0)
const origin=shifted(a,b,-192,-192)
near(origin[0],0);near(origin[1],179.9997)
const layer=await sampleLayer(0,180,10,500,async(z,x,y)=>new Float32Array(65536).fill((x===1024?2:0)+(y===512?4:0)))
near(layer(0,0),3)
for(const lat of [0,45.9,62.1,84,-84]){
 let tiles=0
 const r=await reliefAt(lat,10,async()=>{tiles++;return new Float32Array(65536).fill(213)})
 assert.ok(tiles<=18);assert.equal(r.base,213);assert.ok(r.y.every(x=>x<=0&&Number.isFinite(x)))
}
const fail=async()=>{throw Error('offline')}
assert.equal(await reliefAt(34,61,fail),null)
const job={kind:'map',lat:47,lon:-122,relief:true}
const flat=async()=>({buildings:[],roads:[],water:[],green:[]})
assert.ok((await district(job,flat,fail)).noRelief)
assert.ok((await district(job,fail,async()=>({base:849}))).noMap)
await assert.rejects(district(job,fail,fail))
let input=0
await district({...job,relief:false},flat,async()=>{input++})
assert.equal(input,0)
const originalFetch=globalThis.fetch
try{
 globalThis.fetch=async path=>{
   if(!path.startsWith('./locations/'))throw Error('Network unreachable')
   return {json:async()=>JSON.parse(read('dist/'+path))}
 }
 for(const spec of overlooks){
   const g=await district({...job,lat:spec.lat,lon:spec.lon},fail)
   assert.ok(g.noMap&&g.relief.y instanceof Float32Array)
   assert.equal(g.relief.y.length,7056)
   assert.ok(Math.max(...g.relief.y)>1500)
   assert.equal(mountains(g.relief).length,13824)
   assert.equal(mountains(g.relief,0).length,3456)
 }
 const mountain=await overlookDestination('fuji')
 assert.ok(takeMesh(mountain).static[3]>0)
 assert.equal(route(new URL(linkTo(mountain,base)).search).overlook,'fuji')
 assert.equal(linkTo({...mountain,lat:mountain.lat+.1},base),null)
}finally{globalThis.fetch=originalFetch}
for(const field of fields){
 assert.equal(route('',field.id).field,field.id)
 const g=generateField(field.id,field.seed)
 assert.deepEqual(g,generateField(field.id,field.seed))
 assert.notDeepEqual(g,generateField(field.id,field.seed+1))
}
const s=await fieldDestination('quay'),city=takeMesh(s)
// Both 18 mm and 135 mm can resolve every facade within 160 m at the
// common optical footprint. Include the ultrawide below that threshold.
const wide=buildCity({...s,lens:9})
const low=buildCity({...s,lens:18})
const high=buildCity({...s,lens:135})
assert.ok(high.stats.detailed>=low.stats.detailed&&low.stats.detailed>wide.stats.detailed)
assert.ok(high.stats.distant<low.stats.distant&&low.stats.distant<wide.stats.distant)
assert.ok(low.stats.ornaments>wide.stats.ornaments&&wide.stats.ornaments>0)
assert.ok(high.stats.ornaments>low.stats.ornaments&&low.stats.ornaments>0)
assert.ok(city.stats.distant&&city.stats.detailed&&city.stats.footprints)
assert.ok(cameraTree(high.static,s,formats[0]).length<=sceneWords(solidLimit))
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
e.upload(city.static,moving(s,city),read('dist/type.bin'))
function render(polar){
 e.set(pack({...s,polar}));return e.batch(80,48,0,48,0,2)
}
const h=render(0),v=render(90)
assert.ok(h.every(Number.isFinite)&&v.every(Number.isFinite))
assert.ok(h.some((x,i)=>Math.abs(x-v[i])>.002))
console.log('Glass Quay wide and telephoto geometry',low.stats,high.stats)
s.objects=[{x:4,y:1,z:91}]
for(let i=1;i<=7;i++){
 s.target[2]=135;assert.equal(advance(s),false)
 const j=scheduled(s)
 advance(s);assert.equal(scheduled(s),j)
 await j.ready
 assert.ok(!j.error)
 s.target[2]=198
 assert.equal(advance(s),true)
 assert.equal(s.oz,192*i)
 assert.equal(s.oz+s.target[2],192*i+6)
 assert.equal(s.oz+s.objects[0].z,91)
 assert.equal(takeMesh(s).key,s.key)
}
s.objects=[]
const url=new URL(linkTo(s,base)),r=route(url.search)
assert.equal(url.pathname,'/LumenTrace/quay.html')
assert.equal(r.oz,1344);assert.equal(r.seed,s.seed)
const loaded=restoreLink(await fieldDestination(r.field,r.seed,r.date,r.hour,r.ox,r.oz),url.hash)
assert.equal(loaded.key,s.key);near(loaded.target[2],s.target[2])
assert.equal(linkTo({...s,field:null,key:'pin-private'},base),null)
const last=s.key
s.target[2]=143;advance(s,undefined,fail);await scheduled(s).ready
assert.ok(scheduled(s).error);assert.equal(advance(s),false);assert.equal(s.key,last)
let resolve
const stale={...s,target:[163,1,0]}
advance(stale,undefined,()=>new Promise(r=>resolve=r))
stale.key='new-scene';resolve({})
await scheduled(stale).ready
assert.ok(!scheduled(stale).g);assert.equal(stale.key,'new-scene')
for(let i=0;i<48;i++)attach('pin-test-'+i,{})
assert.ok(places.size<=18)
console.log('Tile seams, missing layers, bundled relief, optical detail, polarizer, 1.34 km of rebasing, stale work, bounded patches and link privacy passed')
