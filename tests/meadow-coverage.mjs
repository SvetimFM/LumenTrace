// A camera sector must not decide which physical blades exist. Exercise
// both sides of the original 30,000-solid cliff on generated districts.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,detailView,buildCity,cameraTree} from '../dist/streets.js'
import {frameField,generateField} from '../dist/field.js'
import {pier} from '../dist/continuum.js'
import {formats} from '../dist/world.js'

// Inspect the actual tree the kernel walks. A raw payload count misses
// stale leaf offsets after compaction or after a second traversal is added.
function planting(a,sourceLength,base=0){
 const leaves=[],seen=new Set()
 for(let k=4+base;k<4+base+8*a[base];k+=8){
   const j=a[k+7]
   if(!j)continue
   assert(j>=a[1]&&j+16<=sourceLength&&(j-a[1])%16===0)
   assert(!seen.has(j),'a second reference double counts shadow transmission')
   seen.add(j)
   if(a[j+3]===9&&a[j+10]===129)leaves.push(a.subarray(j,j+16).join(','))
 }
 assert.equal(seen.size,(sourceLength-a[1])/16)
 return leaves.sort()
}

let maximum=0
for(const [key,seed,expected] of [['quay',8322,320],['alpine',8322,336],['estuary',9413,288],['seattle',8322,365],['london',9413,921]]){
 const generated=!['seattle','london'].includes(key)
 const map=generated?generateField(key,seed):JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,map)
 const home=street(key,key,'2026-06-14',19.5,0,false)
 const s=Object.assign(generated?frameField(home,key):home,{seed})
 let first
 for(const [pixels,position] of [[8192,pier.anchor],[512,[-110,1.25,-207]],[4096,[0,1.25,0]]]){
   const eye={...s,target:position}
   const city=buildCity(eye,{...detailView(eye),pixels})
   const q=city.static
   const packed=cameraTree(q,{...eye,optic:1},formats[0])
   maximum=Math.max(maximum,packed.length)
   assert(packed.length<=1440012)
   assert(city.instances.length<=30000&&q.every(Number.isFinite))
   const leaves=planting(q,q.length)
   const masks=q.slice(4+8*q[0],q[1])
   assert.equal(masks.byteLength,city.stats.maskBytes)
   assert.equal(leaves.length,expected,key+' planted volumes')
   assert.equal(leaves.length,city.stats.grass)
   assert.deepEqual(planting(packed,q.length,packed[2]),leaves)
   assert.deepEqual(packed.subarray(4+8*q[0],q[1]),masks)
   console.log(key,pixels,leaves.length,masks.byteLength,city.instances.length,packed.length)
   if(first)assert.deepEqual({leaves,masks},first)
   first??={leaves,masks}
 }
}
console.log('Maximum camera packet',maximum)
