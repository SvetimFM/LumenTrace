// Compare incremental assembly with a cold refit and replay the exact GPU
// update ranges into a private buffer. A skipped frame, a camera reordering
// or an edit at the same timestamp must never leave stale triangles behind.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {meadowSetup} from './meadow-fixture.mjs'
import {compactPlants} from '../dist/plant-packet.js'
import {plantInstance} from '../dist/subjects.js'
import {plantedScene} from '../dist/light-field.js'
import * as residency from '../dist/residency.js'

const map=JSON.parse(readFileSync('dist/locations/seattle.json'))
const {scene,city}=meadowSetup(map,'plaza')
const beds=city.habitat.patches.filter(b=>!b.waterfront)
assert.ok(beds.length>=5)
let prior,sent,cache=new Float32Array(1048576),words=0,skipped=0,moving=0
for(const [i,n] of [4,4,4,4,4,4,2,2,2,2,5,5,5].entries()){
 const patches=beds.slice(0,n)
 if(i===2||i===3)patches.reverse()
 const entries=patches.map((patch,k)=>{
   const study=plantedScene({...scene,time:i===3?2/60:i/60},patch)
   if(i===3&&k===0)study.blooms.points[1]+=.006
   return {mesh:plantInstance(study),wing:i===8?-1:1}
 })
 const packet=compactPlants(entries,false,prior)
 const cold=compactPlants(entries,false)
 const {vertices:v,detail}=packet
 const data=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 for(const [a,b] of [[v,cold.vertices],[detail,cold.detail]]){
   if(!data(a).equals(data(b)))assert.fail('Cold mismatch '+[i,a.findIndex((x,k)=>x!==b[k])])
   words+=a.length
 }
 prior=packet
 if(i===1||i===11)continue
 if(i===7)sent=null
 const first=residency.vertexStart(sent,v)
 let updated=0
 const upload=(start,count)=>{
   cache.set(v.subarray(start,start+count),start)
   updated+=count
 }
 if(residency.writeVertices)residency.writeVertices(sent,v,upload)
 else upload(first,v.length-first)
 assert(data(cache.subarray(0,v.length)).equals(data(v)),'GPU retained a stale pose at '+i)
 if(sent&&first&&v.length===sent.length&&!data(sent).equals(data(v)))moving++
 skipped+=v.length-first-updated
 sent=v
}
console.log({words,moving,skipped})
assert.ok(moving>3&&skipped>250000,'Re-uploaded all the static flowers with their moving bees')
