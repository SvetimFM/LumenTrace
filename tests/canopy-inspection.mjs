import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {growTree,plantCanopy} from '../dist/canopy.js'
import {tree} from '../dist/streets.js'
import {generate,engine,pack} from '../dist/world.js'

// Zoom must never move an existing piece of bark, bud or leaf volume.
for(const date of ['2026-06-15','2026-10-22','2026-01-04']){
 for(const street of [true,false])for(let species=0;species<=4;species++){
   const specimen={x:3,z:2,h:species===4?1.2:9.4,key:155484,species,street}
   let previous=[]
   for(let level=0;level<=4;level++){
     const next=new Set(growTree(specimen,date,47,level).map(q=>JSON.stringify(q)))
     for(const part of previous)assert(next.has(part),'changed geometry at tier '+level+' for species '+species)
     previous=next
   }
 }
}

// A clear view to one distant maple past a dense stand of closer trees.
// The background stand largely consumes the budget in every camera cell.
const trees=[[0,85,9,.9,0]]
for(let x=12;x<152;x+=4)for(let z=-80;z<80;z+=4)trees.push([x,z,9,.2,2])
const g={lat:47,synthetic:true,trees,green:[],buildings:[],water:[]}
const s=Object.assign(generate(),{seed:8322,date:'2026-06-15',type:6,style:1,objects:[],
 target:[0,1.6,0],yaw:0,pitch:0,distance:0,focus:85,wind:0,rain:0})
const e=engine(new WebAssembly.Module(readFileSync(process.env.CANOPY_WASM||'dist/lens.wasm')))
function view(z,pixels,inspect,lens,eye=0){
 const parts=[],stats={}
 plantCanopy(parts,g,s,{x:0,z,pixels,inspect},[],7300,stats)
 assert(parts.length<=7300)
 assert.equal(stats.trees,trees.length)
 const maple=parts.filter(q=>q[0]<6)
 e.upload(tree(parts),tree([]))
 e.set(pack({...s,target:[0,1.6,eye],lens,focus:85-eye}))
 const hit=e.pick(48,32,96,64)
 assert.equal(hit[9],126)
 return {maple,hit}
}
const wide=view(0,512,null,18)
assert.equal(wide.maple.length,3)
const inspect=Array.from(wide.hit.slice(2,5),v=>Math.round(2*v)/2)
const tele=view(0,4096,inspect,2400)
assert(tele.maple.length>400)
assert.deepEqual(tele.hit,wide.hit)
for(const z of [48,96]){
 const nearby=view(z,1024,inspect,86,z===48?49:wide.hit[4]-.024)
 assert.deepEqual(nearby.maple,tele.maple)
 assert(Math.abs(nearby.hit[4]-tele.hit[4])<.0001)
}
console.log('Five species, additive zoom, stable bark hits from 85 m to 24 mm, dense canopy budget passed.')
