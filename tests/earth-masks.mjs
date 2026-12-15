// Guard the exact byte layout shared by the walking sampler and planetFilm.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {unpackMasks,maskBytes,landAt,arcticRows,coasts,coastalLand} from '../dist/earth-coast.js'
import {installPlanet} from '../dist/earth-film.js'

const bytes=readFileSync(new URL('../dist/earth-masks.bin',import.meta.url))
assert(bytes.length<200000)
assert.throws(()=>unpackMasks(bytes.subarray(0,-1)),/Earth masks/)
assert.throws(()=>unpackMasks(Uint8Array.of(128)),/Earth masks/)
assert.throws(()=>unpackMasks(Uint8Array.of(127,1,2)),/Earth masks/)
assert.throws(()=>unpackMasks(Buffer.concat([bytes,Buffer.from([129,0])])),/Earth masks/)
const atlas=unpackMasks(bytes)
assert.equal(atlas.length,maskBytes)
for(const [index,runs] of arcticRows.entries()){
 for(let x=0;x<4096;x++){
   const i=(210+index)*4096+x
   assert.equal((atlas[i>>3]>>(i&7))&1,runs.filter(n=>n<=x).length%2)
 }
}
for(const [lat,lon,land] of [[48.8,2.3,true],[0,0,false],[44,-121,true],[44,-127,false],
 [47.6077,-122.3427,true],[47.625,-122.26,false],[71.1,4,false]]){
 assert.equal(landAt(atlas,lat,lon),land)
}
// Install at a nonzero offset and ensure adjacent heap regions survive.
const offset=64,size=maskBytes+512*512*4,heap=new Uint8Array(size+2*offset).fill(17)
installPlanet({memory:heap,portrait:()=>offset},bytes)
assert.deepEqual(heap.subarray(offset,offset+maskBytes),atlas)
assert(heap.subarray(0,offset).every(v=>v===17)&&heap.subarray(offset+size).every(v=>v===17))
// The original 512², six-octave cloud texture must remain byte-identical.
const noise=heap.subarray(offset+maskBytes,offset+size)
assert.equal(createHash('sha256').update(noise).digest('hex'),'aa30b8bcade02a52372d88cf9482c91b5a050148213e12408e3679df5019300a')
let requests=0
globalThis.fetch=async url=>{
 assert(url.pathname.endsWith('/earth-masks.bin'))
 if(!requests++)return {ok:false}
 return {ok:true,arrayBuffer:async()=>bytes}
}
await assert.rejects(coasts(),/unavailable/)
const [first,second]=await Promise.all([coasts(),coasts()])
assert.equal(first,second)
assert.equal(await coastalLand(47.625,-122.26),false)
assert.equal(requests,2,'One retry after failure and no repeated Earth downloads')
console.log('Packed Earth masks, Arctic seam, coastal sampling, cloud texture, bounds and warm reuse passed.')
