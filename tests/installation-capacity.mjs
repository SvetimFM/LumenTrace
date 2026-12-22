// A completely occupied user layer still has an editable authored setup.
// Check every material record and emitter beyond inline slot 23, the local
// journal and public links before comparing the actual linear film.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {fullDistrict} from './installation-fixture.mjs'
import {entityTags} from '../dist/entity.js'
import {replayEdits} from '../dist/world-edits.js'
import {lampOffset} from '../dist/practical.js'
import {editStage,describeStage,stageSchema} from '../dist/agent-stage.js'
import {buildCity,moving} from '../dist/streets.js'
import {pack,engine} from '../dist/world.js'
import {setFinish} from '../dist/stage.js'
import {restoreLink,linkTo} from '../dist/share.js'
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
for(const id of ['tokyo','canyon','alpine']){
 const n=24+(id==='tokyo'?10:id==='canyon'?16:9)
 const {s,prior,newScene,apply}=fullDistrict(id,24,id==='tokyo'?JSON.parse(read('dist/locations/tokyo.json')):null)
 assert.equal(s.objects.length,n,id+' incomplete setup')
 assert.deepEqual(s.objects.slice(0,24),prior.objects)
 assert.equal(new Set(entityTags(s).slice(1)).size,n)
 assert.equal(describeStage(s,{width:160,height:90}).maxObjects,n)
 assert.throws(()=>editStage(s,{action:'add'}),/full/)
 assert(stageSchema.properties.id.maximum>=n-1)
 const result=editStage(s,{action:'update',id:n-1,material:'Gold',glow:4},{width:160,height:90})
 assert.equal(result.objects.at(-1).glowPower,4)
 const rewind=structuredClone(result)
 replayEdits(rewind,1.5)
 assert.deepEqual(rewind.objects,prior.objects)
 replayEdits(rewind,2)
 assert.deepEqual(rewind.objects,result.objects)
 const restored=restoreLink(newScene(),new URL(linkTo(result,'https://lumen.example')).hash)
 assert.deepEqual(entityTags(restored),entityTags(result))
 assert.equal(restored.objects.at(-1).glowPower,4)
 assert.equal(apply(newScene(),restored).objects.length,n)
 const params=pack(result)
 const lamps=result.objects.filter(o=>o.material==='Light'&&o.energy>0||o.glowPower>0)
 assert(params[53]>=lamps.length)
 for(let i=0;i<lamps.length;i++){
   const k=lampOffset(i),object=result.objects[params[k+7]]
   assert(object)
   assert.equal(params[k],Math.fround(object.x))
   assert.equal(params[k+3],Math.fround(object.r))
 }
 // No amount of invisible, distant chrome should change a daylight
 // subject's energy. Compare the 25th through 40th slots to inline ones.
 const extra=structuredClone(result)
 for(const o of extra.objects.slice(0,24)){
   o.glowPower=0
   o.z=-450
   setFinish(o,'Chrome')
 }
 const only={...extra,objects:extra.objects.slice(24)}
 const geo=buildCity(only)
 const render=s=>{
   lens.upload(geo.static,moving(s,geo),read('dist/type.bin'))
   lens.set(pack(s))
   return lens.batch(144,81,0,81,0,2).slice()
 }
 const a=render(extra),b=render(only)
 const error=a.reduce((r,x,i)=>r+Math.abs(x-b[i]),0)/a.length
 assert(a.some(x=>x>.01))
 const dim=structuredClone(extra)
 for(const o of dim.objects)o.energy=o.glowPower=0
 const dark=render(dim)
 assert(a.some((x,i)=>x-dark[i]>.01),id+' supplemental light missing from film')
 console.log(id,n,'editable objects, inline versus extended linear MAE',error)
 assert(error<.0005)
}
