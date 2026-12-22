import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,pack,generate} from '../dist/world.js'

// Each photon owns its random stream. Merge in the least convenient order,
// including a one-path fragment and partitions crossing every stratum.
// Exact (no tolerance) for integer counters and the derived linear film.
const rays=384*384*4,values=384*384*3,scene=generate(4,1558),p=pack({...scene,time:1.7})
for(const name of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 e.set(p)
 const t=performance.now(),reference=e.prepare(true).flux.slice()
 const ms=performance.now()-t
 const photograph=()=>e.batch(80,45,0,45,0,3)
 const expected=photograph()
 assert.equal(typeof e.photons,'function','worker must be able to trace independent light samples')
 const full=e.photons(0,rays),edges=[0,17,7000,31557,190008,rays-1,rays]
 assert.equal(full.length,values)
 assert(full.some(x=>x>0))
 const merged=new Uint32Array(values)
 for(const k of [3,1,4,0,5,2]){
   const piece=e.photons(edges[k],edges[k+1]-edges[k])
   for(let i=0;i<values;i++)merged[i]+=piece[i]
 }
 assert.deepEqual(merged,full)
 assert.throws(()=>e.photons(-1,1),RangeError)
 assert.throws(()=>e.photons(rays,1),RangeError)
 assert.throws(()=>e.installFlux(merged.subarray(0,values-1)),RangeError)
 e.installFlux(merged)
 assert.deepEqual(e.prepare(true).flux,reference)
 assert.deepEqual(photograph(),expected)
 // Clearing the light must really change the picture even on a cache hit.
 e.installFlux(new Uint32Array(values))
 assert(e.prepare(true).flux.every(x=>x===0))
 assert.notDeepEqual(photograph(),expected)
 e.set(pack({...scene,time:1.71}))
 assert(e.prepare(true).flux.some(x=>x>0))
 e.set(p)
 assert.deepEqual(e.prepare(true).flux,reference)
 console.log(name,'indexed caustics, six shuffled partitions, exact counters and film',ms.toFixed(1),'ms')
}
